# 21

[Open the reader](https://outkult.github.io/21/).

Use Node 26. Run `npm ci --prefix previews` and `npm test --prefix previews`. The Website workflow builds the browser client and publishes the selected main revision to GitHub Pages. Authentication and course data come from the reader API.

### Forearm geometry

`previews/react/paper/arm.bin` is adapted from [BodyParts3D](https://github.com/Kevin-Mattheus-Moerman/BodyParts3D/tree/2c83c698788cff57f6317bddcf712e7acfbea7d8/assets/BodyParts3D_data/stl). BodyParts3D, (c) The Database Center for Life Science licensed under [CC Attribution-Share Alike 2.1 Japan](https://creativecommons.org/licenses/by-sa/2.1/jp/deed.en). The adapted geometry is distributed under the same license. See [Mitsuhashi et al., 2009](https://doi.org/10.1093/nar/gkn613).

The model combines 34 right upper limb STL meshes with the humerus trimmed to the elbow region. Each record stores the FMA identifier, vertex count and index count as little-endian uint32, then deduplicated XYZ coordinates as int16 in tenths of a millimeter and triangle indices as uint16. The viewer applies a rigid rotation to the radius and hand and approximate weights to the muscle surfaces.
