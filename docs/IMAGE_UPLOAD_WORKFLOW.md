# ChatGPT → GitHub image upload workflow

This document standardizes the connector-based image registration procedure used for this repository and future image assets in other repositories.

## Scope and safety

- Use the connected GitHub account and its existing permissions. Do not ask for, store, or print a personal access token.
- Convert the final image to WebP before upload. Keep the source image unchanged until the uploaded bytes have been verified.
- Stage Base64 chunks only in temporary conversation files. Never commit Base64 text, chunk files, credentials, or unrelated user data.
- Confirm the target repository, branch, destination path, and whether the path already exists before writing.
- Never force-push. If the branch head changes during the operation, re-read the latest branch and rebuild the commit on top of it.

## 1. Prepare and inspect the source

1. Produce the final `.webp` file at the intended resolution and quality.
2. Record the exact byte size and pixel dimensions. Do not silently downscale the image during conversion.
3. Run the repository inspector when a local runtime is available:

   ```sh
   node scripts/inspect-webp.mjs path/to/image.webp
   ```

4. Record both hashes from the inspector:
   - `sha256`: source-file integrity check.
   - `gitBlobSha`: Git's blob SHA-1, calculated from `blob <byte-size>\0` followed by the exact image bytes.

The inspector validates the RIFF/WebP container, chunk boundaries, and dimensions. It does not fully decode pixels or judge visual quality; perform a rendered-image check after upload as well.

## 2. Stage Base64 safely

When a local Node.js 22+ runtime is available, generate the manifest and chunks automatically:

```sh
node scripts/stage-webp-upload.mjs path/to/image.webp assets/stills/image.webp
```

The command writes a `manifest.json` and ordered `part-0001.txt`, `part-0002.txt`, etc. under `.upload-staging/` (ignored by Git). It does not perform a GitHub write. The bundle records the image byte size, dimensions, SHA-256, expected Git blob SHA, Base64 character count, and each chunk's index, length, and SHA-256.

For manual staging, read the exact source bytes, Base64-encode them without modifying the text, and split into **12,000-character chunks** as the current conservative transfer baseline. This is an operational chunk size, not a claimed GitHub API limit.

Check every chunk's actual length and SHA-256 against the manifest. Re-send only a missing or mismatched chunk. Concatenate chunks in numeric order and confirm the reconstructed Base64 character count and decoded byte size equal the manifest. If a connector file-fetch response wraps Base64 with line endings, remove CR/LF only before decoding or sending it to the Git blob API; then validate the normalized Base64 length against the source byte size and require an exact Git blob SHA match. Never remove or alter arbitrary characters to make a payload fit.
## 3. Create the Git blob

Create a Git blob with the GitHub Git Database API using:

- `content`: the reconstructed Base64 text
- `encoding`: `base64`

Compare the returned blob SHA with the source `gitBlobSha` before creating a tree or commit. A mismatch is a hard stop: do not commit the blob. Re-check chunk order, chunk lengths, whitespace, and the original source file.

## 4. Commit without overwriting concurrent work

1. Read the latest target-branch head and its tree.
2. Create a new tree based on that tree, adding or replacing only the requested image path (and explicitly requested metadata files).
3. Create a commit whose parent is the exact head read in step 1.
4. Move the branch ref with an expected-head check and `force: false`.
5. If the expected-head check fails, another commit arrived first. Re-read the branch head and rebuild the tree and commit; never force the old commit over newer work.

For an existing destination, explicitly confirm that replacement is intended. An upload should not silently overwrite a different image.

## 5. Verify after commit

- Confirm the new commit is on the requested branch and contains the intended path.
- Read the file metadata from GitHub and confirm its blob SHA equals the pre-upload `gitBlobSha`.
- Confirm the committed file size and expected dimensions match the manifest.
- Open the rendered image or the relevant gallery/page on a real browser, including Android Chrome when the asset is intended for mobile use.
- Check the relevant GitHub Actions run and Pages deployment status. Do not report deployment success until the run is actually complete and successful.
- Delete temporary Base64 chunk files after verification. Keep only the source image and the non-sensitive manifest/commit details needed for the record.

## Recovery rules

| Failure | Recovery |
|---|---|
| One chunk is absent or has a mismatched hash | Re-send that chunk only, then re-check the reconstructed total length. |
| Reconstructed Base64 length or decoded byte size differs | Stop before GitHub writes; rebuild the staged bundle from the original source. |
| GitHub blob SHA differs from `gitBlobSha` | Stop before commit; inspect encoding, whitespace, chunk ordering, and source identity. |
| Blob creation request has a transient error | Retry the blob request after re-validating the exact Base64 payload. An unreferenced duplicate blob is harmless; do not assume a commit occurred. |
| Branch expected-head check fails | Re-read latest branch state and rebuild the tree/commit on the new head. Do not force-push. |
| Commit is present but image/page is not visible | Check the committed path, renderer/cache, and deployment run separately; do not re-upload blindly. |

## Current automated checks

`npm test` validates the WebP inspector's format parsing and Git blob SHA calculation. `npm run validate:images` scans production `.webp` files under `assets/` and checks their container structure and dimensions. The dedicated `assets/chatgpt-upload-tests/` directory is deliberately excluded because it preserves historical malformed/truncated fixtures for upload regression tests; those fixtures are not silently rewritten or treated as production assets. The Quality workflow runs both checks on pushes and pull requests.

The connector-based transfer itself remains an agent operation: repository-side CI can validate committed assets, but it cannot access a generated image that has not yet been transferred into the repository.
