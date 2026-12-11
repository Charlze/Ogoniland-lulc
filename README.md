# Four Decades of Land Cover Change in Ogoniland, Nigeria (1984–2024)

**Multi-temporal Landsat classification in Google Earth Engine and its spatial relationship to petroleum pipeline infrastructure**

Favour Charles Arenkhe · [Portfolio](https://charlze.xyz) · [LinkedIn](https://www.linkedin.com/in/favourarenkhe)

![Land cover maps of Ogoniland for four epochs](figures/lulc-four-epochs.webp)

## Overview

Ogoniland (Eleme, Gokana, Khana and Tai LGAs, Rivers State) sits in the Niger Delta. It has a long legacy of oil production, spills and remediation (Shell ceased operations in 1993; UNEP environmental assessment 2011; HYPREP clean-up ongoing). This project maps land use and land cover at four points across 40 years. It measures how each class changed and tests whether those changes differ near pipelines.

**Objectives**

1. Acquire and preprocess Landsat imagery for four epochs.
2. Classify five land cover classes with Random Forest.
3. Quantify areal change and classification accuracy.
4. Derive 1984 → 2024 change trajectories.
5. Compare trajectories inside and outside a 1 km pipeline buffer.

## Study area

The dissolved FAO GAUL Level-2 boundary of the four LGAs covers **837.74 km²**. The area has a humid tropical climate with persistent cloud cover, and mangrove, swamp and lowland forest.

## Data

| Epoch | Sensor | Window | Season | Max scene cloud |
|---|---|---|---|---|
| 1984 | Landsat 5 TM | 1984–1989 | all months | 90% |
| 2000 | Landsat 7 ETM+ | 1999–2001 | Oct–Apr | 80% |
| 2011 | Landsat 7 ETM+ | 2010–2012 | Oct–Apr | 80% |
| 2024 | Landsat 8 + 9 OLI | Oct 2023 – Apr 2024 | Oct–Apr | 80% |

All imagery is Landsat Collection 2 Level-2 surface reflectance, accessed in Google Earth Engine.

**Epochs, not single years.** Each label (1984, 2000, 2011, 2024) names an epoch centred near that year, not a single acquisition date. Persistent cloud over the Niger Delta left too few clear scenes in any one year. So the search was widened step by step: multi-year windows, relaxed scene cloud limits, and, for the 1984 epoch, no dry-season filter. Each median composite then has enough cloud-free pixels to cover the whole study area.

## Method

1. **Preprocessing:** surface reflectance scaling (DN × 0.0000275 − 0.2), cloud and cloud-shadow masking from `QA_PIXEL` (bits 3 and 4), and per-epoch median composites clipped to the study area.
2. **Features (9 predictors):** six optical bands (blue, green, red, NIR, SWIR1, SWIR2) plus NDVI, NDWI (green/NIR) and NBR.
3. **Classification:** Random Forest (100 trees), trained separately for each epoch on manually digitised samples. The five classes are Farmland, Forest, Grassland/Shrub, Built-up and Water.
4. **Accuracy:** 80/20 random train/test split of samples per epoch. Reports overall accuracy, kappa, and producer's and user's accuracy.
   Sample points per class and epoch (all in [`training/`](training/)):

   | Epoch | Farmland | Forest | Grassland/Shrub | Built-up | Water | Total |
   |---|---|---|---|---|---|---|
   | 1984 | 20 | 30 | 45 | 16 | 19 | 130 |
   | 2000 | 16 | 73 | 35 | 30 | 23 | 177 |
   | 2011 | 20 | 31 | 26 | 27 | 20 | 124 |
   | 2024 | 21 | 65 | 34 | 67 | 25 | 212 |

5. **Area statistics:** `ee.Image.pixelArea()` grouped by class at 30 m.
6. **Change detection:** transition code = class₁₉₈₄ × 10 + class₂₀₂₄, summarised as change trajectories.
7. **Pipeline analysis (QGIS):** pipelines from OpenStreetMap (QuickOSM) were dissolved and clipped to the boundary. A 1 km buffer forms the *Impact Zone* (133.31 km²) and the remainder is the *Control Zone* (704.49 km²). Zonal Histogram gives the trajectory shares in each zone.
8. **Mapping:** classified rasters exported as GeoTIFF (EPSG:32632, 30 m), with layouts made in QGIS.

## Results

### Accuracy

| Epoch | Overall accuracy | Kappa |
|---|---|---|
| 1984 | 77.78% | 0.710 |
| 2000 | 90.00% | 0.851 |
| 2011 | 91.67% | 0.883 |
| 2024 | 84.44% | 0.784 |

### Class area (km²)

| Class | 1984 | 2000 | 2011 | 2024 |
|---|---|---|---|---|
| Farmland | 38.38 | 27.77 | 208.58 | 207.91 |
| Forest | 335.01 | 134.33 | 264.59 | 374.13 |
| Grassland/Shrub | 431.53 | 578.41 | 288.15 | 151.97 |
| Built-up | 19.99 | 66.32 | 48.65 | 86.22 |
| Water | 12.80 | 30.89 | 27.72 | 17.50 |

### Change trajectories, 1984 → 2024

![Change trajectory map](figures/change-trajectories-1984-2024.webp)

- **214.93 km²** of forest persisted.
- About **120 km²** of forest was lost: 49.74 km² to farmland, 47.52 km² to grassland/shrub, 17.34 km² to built-up and 5.49 km² to water.
- Grassland/shrub became forest (147.58 km²), farmland (135.18 km²) and built-up (55.40 km²).

### Pipeline proximity

![Trajectories with the 1 km pipeline buffer](figures/trajectories-pipeline-buffer.webp)

| Trajectory | Within 1 km of pipelines | Control zone |
|---|---|---|
| Grassland/Shrub → Built-up | 13.24% | 5.36% |
| Stable forest | 13.53% | 28.00% |
| Grassland/Shrub → Forest | 17.22% | 17.64% |
| Forest → Farmland | 4.88% | 6.13% |

Conversion to built-up land is about **2.5× more common** near pipelines, and forest is about **half as likely to persist** there.

## Interpretation

- Forest declined sharply by 2000, then recovered by 2024. This is consistent with secondary regrowth on disturbed or abandoned land, not confirmed restoration of primary forest.
- Grassland/Shrub is read as disturbed land, since there is no natural grassland in the area.
- Built-up growth drew mainly on vegetated land.
- The pipeline buffer shows a **specific spatial association** (more built-up conversion, less forest persistence), not evidence that pipelines caused general degradation.
- The results agree with UNEP (2011) but do **not** map contamination.

## Limitations

- **Landsat 7 SLC-off:** the 2011 epoch uses Landsat 7 after the 2003 scan-line corrector failure. The multi-year median reduces the striping gaps but may not remove them fully.
- **Wide epoch windows:** widening the search was necessary to get usable imagery. As a result, each composite blends several years. The 1984 epoch also mixes seasons, because the dry-season filter had to be dropped. Changes that happened within an epoch window are therefore not resolved, and the 1984 vegetation and water classes may be slightly less comparable with the later epochs.
- **Accuracy assessment:** reported accuracy comes from a model trained on 80% of the samples. The final maps use a model trained on all samples. Test sets are small, so the accuracy figures carry real uncertainty.
- **Cloud masking** uses the cloud and shadow bits only. Dilated-cloud and cirrus flags are not applied.
- **Pipeline data** comes from OpenStreetMap and may be incomplete.

## Repository contents

```
scripts/ogoni_LULC.js    Earth Engine script: compositing, classification, accuracy, areas, transitions, export
training/                643 labelled sample points (GeoJSON and CSV): landcover 1–5, epoch
results/                 Accuracy, class areas, key transitions and pipeline-zone comparison as CSV
figures/                 Final maps
```

## How to run

1. Open the [Earth Engine Code Editor](https://code.earthengine.google.com) (requires an Earth Engine account).
2. Paste in `scripts/ogoni_LULC.js`.
3. Upload `training/ogoniland_training_samples.csv` as a table asset (**Assets → New → CSV file**, with longitude/latitude as the coordinate columns).
4. Replace the four `pointsYYYY` lines in the script with the asset, filtered by epoch:
   ```javascript
   var samples = ee.FeatureCollection('users/YOUR_USERNAME/ogoniland_training_samples');
   var points1984 = samples.filter(ee.Filter.eq('epoch', 1984));  // likewise 2000, 2011, 2024
   ```
   (In the CSV upload, `epoch` becomes a number; in the GeoJSON it is a string.)
5. Run. The results print to the Console and the four GeoTIFF exports appear in the Tasks tab.

## Tools

Google Earth Engine (JavaScript API), QGIS (QuickOSM, Zonal Histogram, print layouts).
