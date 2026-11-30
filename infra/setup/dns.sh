# Bind the site to an existing authoritative public zone, or provision a new one.
# The caller supplies the preferred zone IDs of an installed stack, when available.
zone_nameservers() {
  jq -r '[.DelegationSet.NameServers[] | ascii_downcase | rtrimstr(".")] | sort | .[]' <<< "$1"
}

resolve_public_zone() {
  local domain=$1 preferred=$2 hint=$3 account=$4
  local dns names available id selected='' zone expected created lookup_failed=false
  if ! dns=$(dig +short +time=4 +tries=2 NS "$domain."); then
    dns=''
    lookup_failed=true
  fi
  names=$(printf '%s\n' "$dns" | tr '[:upper:]' '[:lower:]' | sed -n 's/\.$//p' | LC_ALL=C sort -u)
  if [[ -n "$preferred" ]]; then
    selected=${preferred#/hostedzone/}
  else
    available=$(aws_site route53 list-hosted-zones-by-name --dns-name "$domain" --output json | jq -r --arg name "$domain." '.HostedZones[] | select(.Name == $name and .Config.PrivateZone == false) | .Id | ltrimstr("/hostedzone/")')
    if [[ -z "$available" ]]; then
      printf 'Creating public hosted zone for %s.\n' "$domain"
      created=$(aws_site route53 create-hosted-zone --name "$domain" --caller-reference "first-light-$account-$domain" --output json)
      selected=$(jq -er '.HostedZone.Id | ltrimstr("/hostedzone/")' <<< "$created")
    elif [[ "$available" != *$'\n'* ]]; then
      selected=$available
    else
      while IFS= read -r id; do
        zone=$(aws_site route53 get-hosted-zone --id "$id" --output json)
        if [[ "$(zone_nameservers "$zone")" == "$names" ]]; then selected=$id; break; fi
      done <<< "$available"
      if [[ -z "$selected" ]] && grep -Fxq "$hint" <<< "$available"; then selected=$hint; fi
      if [[ -z "$selected" ]]; then
        printf 'Multiple public zones for %s: %s. Set the corresponding PRIMARY_HOSTED_ZONE_ID or SECONDARY_HOSTED_ZONE_ID and rerun.\n' "$domain" "$available" >&2
        return 1
      fi
    fi
  fi
  zone=$(aws_site route53 get-hosted-zone --id "$selected" --output json)
  jq -e --arg name "$domain." '.HostedZone.Name == $name and .HostedZone.Config.PrivateZone == false' <<< "$zone" >/dev/null || { printf 'Zone %s is not the public zone for %s.\n' "$selected" "$domain" >&2; return 1; }
  expected=$(zone_nameservers "$zone")
  if [[ -z "$names" || "$names" != "$expected" ]]; then
    dns_pending=true
    if [[ "$lookup_failed" == true ]]; then
      printf '\nThe workstation could not resolve the nameservers for %s. Check its DNS connection. Zone %s expects:\n%s\n' "$domain" "$selected" "$expected"
    else
      printf '\nDelegation is not yet visible for %s (zone %s). The assigned nameservers are:\n%s\n' "$domain" "$selected" "$expected"
      printf 'If moving live DNS, copy its existing records into this zone before changing the registrar delegation.\n'
    fi
  else
    printf 'Using delegated zone %s for %s.\n' "$selected" "$domain"
  fi
  resolved_zone=$selected
}
