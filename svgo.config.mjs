export default {
  // The illustrated assets animate nested SVG groups with CSS transforms.
  // Structural SVGO passes such as collapseGroups/convertTransform move the
  // positioning transform onto the animated group; CSS then replaces it and
  // makes the artwork jump or sway around the wrong axis. Keep optimization
  // deliberately lossless for structure, dimensions, styles, and IDs.
  multipass: false,
  plugins: [
    'removeDoctype',
    'removeXMLProcInst',
    'removeComments',
    'removeMetadata',
    'removeUnusedNS',
    'removeEmptyAttrs',
    'sortAttrs'
  ]
};
