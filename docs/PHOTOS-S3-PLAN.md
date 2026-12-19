# Plan: serve place photos from our own S3 bucket

**Status:** proposal for review. No code or AWS changes yet.
**Proposed by:** Sachin. **Needs approval from:** Jeevan (owns the catalogue and its photos) and Developer 1 (owns the backend and infrastructure).

## Today

- Each destination in `shared/catalogue/destinations.ts` can have an `image` with four fields:
  - `url`: a 960 px `upload.wikimedia.org` thumbnail
  - `sourceUrl`: the file's Commons page
  - `credit`
  - `license`
- 32 of the 80 destinations have a photo.
- The `check-in` function (`amplify/functions/check-in/game-map.ts`) only returns `image` for **discovered** places, so a photo is never sent for an undiscovered place.
- The browser loads the photo straight from Wikimedia:
  - `DiscoveryOverlay`
  - `DestinationSheet`
  - Discoveries
  - Passport stamps
  - Wrapped
- Two documents say this is how it's meant to work, so this proposal changes a team decision:
  - `TASKS.md`, Jeevan's task 2: "add `image` … from Wikimedia Commons".
  - `shared/types.ts`: "A photo linked from Wikimedia Commons (no copies on our servers)".

## Why change

- **Speed:** a CloudFront edge in India is closer and more consistent than Wikimedia's servers, which matters most for the discovery moment on mobile data.
- **Reliability:** no dependence on Wikimedia being up, or on files being renamed or deleted there. A broken link today shows no photo at all.
- **Control:** we choose the sizes and caching headers, and can serve a smaller size to phones.
- **Wrapped share image:** `html-to-image` needs CORS-friendly images. On our own domain we control that header.

## Design

### 1. Storage: a private S3 bucket behind CloudFront

- Add the bucket and distribution in `amplify/backend.ts` with CDK, next to `CatalogueTable`:
  - `aws-cdk-lib/aws-s3`
  - `aws-cdk-lib/aws-cloudfront`
  - `aws-cdk-lib/aws-cloudfront-origins`

  These are already part of `aws-cdk-lib`, so **no new dependencies**.
- Bucket settings:
  - block all public access
  - S3-managed encryption
  - `RemovalPolicy.DESTROY`, like the catalogue table: the source of truth is still Commons plus the catalogue in git
  - tagged `project: charted` like everything else
- Only CloudFront reads the bucket, through Origin Access Control. **Listing is off**, so nobody can browse the files.
- CloudFront settings:
  - HTTPS only
  - long cache headers (`Cache-Control: public, max-age=31536000, immutable`)
  - `Access-Control-Allow-Origin` for our app origins
- Expose the CDN domain with `backend.addOutput({ custom: { photoCdn } })`. The upload script reads it from there, as `sync-catalogue.ts` reads the catalogue table name. The app itself never needs it.

**Why not plain `defineStorage`:** Amplify Storage hands out access per Cognito user. Here only the server decides who may see a photo. It does that by sending the URL only for discovered places, so a CDN with no client permissions is simpler.

### 2. Keeping undiscovered places secret

This is the rule that matters most. A photo URL must never reveal a place before discovery.

- **Names:** each object gets a random key: `photos/<random 128-bit id>/960.jpg` and `…/480.jpg`. Nothing in the URL names the place, and without listing a key can't be guessed.
- **Delivery:** the key lives only in the server-side catalogue (git and `CatalogueTable`), never in `src/`. It reaches a player only inside a **discovered** place, as it does today.
- **Existing safeguard:** `scripts/check-bundle.ts` already fails the build if an undiscovered name leaks into `dist/`. It stays as is.
- **Why not signed URLs:** we considered short-lived signed URLs. They expire while a map is cached in IndexedDB, which would break photos offline and when going back to Passport. Random keys give the same protection without expiry.

### 3. Data shape

The shape doesn't change. `DestinationImage.url` simply points at our CDN:

```ts
image: {
  url: 'https://<photoCdn>/photos/9f3c…/960.jpg',   // was upload.wikimedia.org
  sourceUrl: 'https://commons.wikimedia.org/wiki/File:…', // unchanged: credit still links to Commons
  credit: '© Yann Forget / Wikimedia Commons',             // unchanged
  license: 'CC BY-SA 4.0',                                  // unchanged
}
```

- **Optional addition:** a `srcSmall` field for the 480 px copy, used on phones.
- **Validation:** `shared/catalogue/validate.ts` accepts a `url` on either `upload.wikimedia.org` or the CDN domain, and rejects any other host.

### 4. Uploading: `scripts/sync-photos.ts`

The script follows `scripts/sync-catalogue.ts`:

- **Same safety rule:** it targets the backend in `amplify_outputs.json`, and only if that's a sandbox or an explicitly named branch, **never production by accident**.
- **For each destination with an `image`:**
  - download Wikimedia's own 960 px and 480 px thumbnails, so we need no image library and no new dependency
  - upload both with `aws s3 cp` and the right `Content-Type` / `Cache-Control`
  - write out the new keys
- **Reruns are safe:** it skips files already uploaded.
- **Catalogue file:** it prints, or optionally writes, the updated `image.url` values for `destinations.ts`. Jeevan reviews that change like any other catalogue change.
- **Licences:** it refuses any photo whose licence isn't CC0, public domain, CC BY or CC BY-SA, the same list as today.

### 5. Licensing

- Copying the files is allowed under these licences as long as we credit the author, name the licence and link to it. Adapting a CC BY-SA photo also means sharing the adapted version under the same licence.
- We already show the credit and licence next to every photo, and resizing doesn't change that.
- `sourceUrl` keeps linking to the Commons page.
- Add a short "Photos" section to a credits page (like `public/earth/CREDITS.md`) saying copies are served from our CDN under each file's licence.

### 6. App changes

These are small. The image components already use `place.image.url`.

- Use the 480 px copy on phones (`srcSet`), if we add `srcSmall`.
- Add `crossOrigin="anonymous"` where Wrapped draws photos, so `html-to-image` can capture them.
- `customHttp.yml`: when a Content-Security-Policy is added later, list the CDN host under `img-src`. There's no CSP today, so nothing to change now.

## Rollout

1. **Sandbox:** deploy the bucket and CDN to your own sandbox (`npx ampx sandbox`), run `sync-photos.ts` against it, and point the local catalogue at it. Check:
   - the discovery overlay
   - the destination sheet
   - Discoveries
   - Passport
   - Wrapped share
   - offline reload
2. **PR:** one PR with the backend change, the script, validation and tests. Jeevan and Developer 1 review it.
3. **Branch environment:** Amplify Hosting deploys the PR's branch backend. Run the script there and check again.
4. **Production:** after merge, Amplify deploys the bucket and CDN. Run `sync-photos.ts` once against production, **only by someone with production access and the team's go-ahead**. Then run `sync-catalogue.ts` so the live catalogue uses the new URLs.
5. **Rollback:** point `image.url` back at Wikimedia and run `sync-catalogue.ts` again. The bucket can stay or be removed. Nothing else depends on it.

## Tests

- `validate.ts`: accepts Wikimedia and CDN hosts, and rejects others and `http:` URLs.
- `game-map` (check-in function): a mystery still never contains `image`, and a discovered place does.
- `sync-photos.ts`: the key generator never includes the destination id or name, the licence filter works, and reruns upload nothing new.
- `check-bundle.ts`: still passes, with no catalogue or keys in `dist/`.
- e2e: the discovery photo loads from the CDN in a branch environment.

## Cost

About 32 photos × 2 sizes × ~150 KB ≈ 10 MB stored. Storage and traffic at this size cost a few cents a month, and CloudFront's free tier likely covers it.

## Open questions for the team

1. Do we agree to change the "no copies on our servers" decision in `TASKS.md` and `shared/types.ts`?
2. Plain `*.cloudfront.net` domain, or a custom one like `photos.<our domain>`? A custom domain needs a certificate and DNS.
3. Should we add the 480 px phone size now, or ship 960 px only first?
4. Who runs the production upload, and when?
