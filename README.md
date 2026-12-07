# deadmanoz.xyz

G'day, this is the GitHub repo for deadmanoz.xyz.

Please open an issue or a PR if I've made a mistake in any of my writings or data analysis, or something is not working as expected.

Cheers!

## Paper images

The Paper toggle (or `?theme=paper`) selects monochrome covers and illustrations, including the enlarged figure view. Social previews and feeds use the original artwork.

Keep referencing the colour original in post Markdown and frontmatter. Run `just paper-images` after adding or replacing local artwork. It finds covers and inline images in routable posts, generates full-size grayscale siblings, and records their paths, dimensions and hashes in `src/lib/paper-images.json`. Commit the assets and manifest together when publishing a post.

- **Covers and screenshots.** The default conversion lifts shadows on covers and preserves screenshot tones. For a light-ground interpretation of a dark illustration, use `just paper-images --light /assets/path/image.png`. Use `--reset` with the same original URL to restore the default conversion.
- **Technical diagrams.** Export the colour and white-paper editions from the editable source. Place `diagram.png` and `diagram-dc1.png` together. The generator recognises a supplied monochrome sibling on first import. After updating an existing authored edition, use `just paper-images --authored /assets/path/diagram.png` to verify and register the pair. Use labels, marker shapes and line styles for distinctions that rely on colour.
- **Verification.** `just check-paper-images` checks the referenced files against their recorded hashes and runs as part of `just check`. Open the result at article width and in the enlarged view to check lettering and legends.

Generation uses ImageMagick 7 (`magick`) and, for SVG inputs, librsvg (`rsvg-convert`). The build and the integrity check read the committed assets directly.
