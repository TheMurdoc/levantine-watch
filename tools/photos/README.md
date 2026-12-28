# Your own photos → a building on the 3D map

`build.py` turns 40 to 80 photos of one building into a model of 300 to 700 KB and puts it in its place on `cyprus-3d.html`. It runs on a normal PC. No NVIDIA card is needed.

## Take the photos

- **All the way round, in small steps.** One photo every 5 to 8 degrees, so 45 to 70 for one round. Each shows most of what the one before shows.
- **The top edge must be in the photo.** What is cut off at the top of the photos is missing on the model. For a tower of 20 m stand 30 m away, or hold the phone upright.
- **The roof needs a drone.** From the ground there is no roof on the model. With a drone, fly one round halfway up and one above the roof. Check the rules for your drone and the place first.
- One phone or camera, one zoom, location switched on, landscape. A cloudy day is best: no hard shadows.
- Plain walls, glass and water do not work well. Stone does.
- Only photos of your own, or with a licence that allows it. Pictures from Google, news sites or Instagram are neither yours nor taken for this.

## Install, once. Ubuntu in WSL, about 2.5 GB

```sh
sudo apt-get update && sudo apt-get install -y curl bzip2
mkdir -p ~/.local && curl -Ls https://micro.mamba.pm/api/micromamba/linux-64/latest | tar -xj -C ~/.local bin/micromamba
~/.local/bin/micromamba create -y -p ~/photos3d -c conda-forge "colmap>=4" openmvs numpy scipy pillow shapely
```

## Build

Find the building at openstreetmap.org, right-click it, "Query features", and take the number of its way. Then, from the top of this repository:

```sh
~/photos3d/bin/python tools/photos/build.py /mnt/c/Users/YOU/Pictures/my-chapel --id my-chapel --name "My chapel" --kind "Chapel" --by "YOUR NAME" --outline way/NUMBER
```

It writes `3d/models/my-chapel.glb`, adds it to `3d/models.json` and prints the address where you can look at it. The page needs no change. Mapbox's own block in that place goes away by itself.

| If | then |
|---|---|
| "Only 13 of 24 photos could be placed" | Take more, closer together. This is the usual problem |
| The photos have no GPS | Add `--height 12 --looks 45`: the height in metres, and the compass direction that the first photo looks to |
| The building is not in OpenStreetMap | Leave out `--outline`, and add `--keep 15`: the metres around the middle that stay |
| A corner is missing | The outline in OpenStreetMap is simpler than the building. Keep more around it: `--margin 4` (metres, 2.5 without it) |
| It is too coarse | `--width 1600` (about 2.5 times slower), `--triangles 20000`, `--picture 2048` |

## Tested

On 28 December 2026, on two processor cores without a graphics card:

- **Virtual photos of our own model of Kolossi Castle,** because there the truth is known. GPS with 4 m of noise, like a phone's, and three positions that were plainly wrong:

  | Photos | Placed | Castle found |
  |---|---|---|
  | 6 from the front | 5 | 9 % |
  | 12 around, on foot, every 30 degrees | 3 | 13 % |
  | 24 around, on foot, every 15 degrees | 13 | 19 % |
  | 48 around, on foot, every 7.5 degrees | 48 | 46 %: the walls up to 14.6 of 21.6 m, because the top was cut off in most photos, and no roof |
  | 72: 24 on foot, 48 by drone from two heights | 72 | 78 % |

  "Found" is the share of the whole surface within 15 cm, before the model was made small. The small model of the 72 photos (about 350 KB) stands 10 cm from the right place, half a degree off, and its
  middle error is 14 cm. Without the outline it stands 3 m off. The cameras took 7 minutes and the surface 34, at 760 pixels a photo.
- **Eleven real photos** of a French castle, all from the front (the public set https://github.com/openMVG/ImageDataset_SceauxCastle): all placed, 6 minutes. The front is there
  in full, and there is nothing behind it.

Not tested: photos from a phone in Cyprus.
