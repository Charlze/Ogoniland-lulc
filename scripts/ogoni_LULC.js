// =========================================================================
// Four decades of land use and land cover change in Ogoniland, Nigeria
// (1984-2024): Landsat + Random Forest in Google Earth Engine
//
// Author: Favour Charles Arenkhe
//
// HOW TO RUN
// Paste into the Earth Engine Code Editor (https://code.earthengine.google.com).
// The training samples are NOT defined in this file. In the original project
// they are geometry imports drawn in the Code Editor, one FeatureCollection
// per class and epoch, each feature carrying a numeric 'landcover' property
// (1=Farmland, 2=Forest, 3=Grassland/Shrub, 4=Built-up, 5=Water):
//   2024: farmland, forest, grassland, builtUp, water
//   2011: farmland_2011, forest_2011, grassland_2011, builtUp_2011, water_2011
//   2000: farmland_2000, forest_2000, grassland_2000, builtUp_2000, water_2000
//   1984: farmland_1984, forest_1984, grassland_1986, builtUp_1984, water_1984
// All 643 samples are provided in ../training/ (GeoJSON and CSV, with
// 'landcover' and 'epoch' properties). Upload the CSV as an asset and filter
// it by epoch to rebuild points1984, points2000, points2011 and points2024;
// see the README "How to run" section.
// =========================================================================

// =========================================================================
// STAGE 1: STUDY AREA DEFINITION (OGONILAND, NIGERIA)

// 1. Load the FAO GAUL Second-Level Administrative Boundaries (LGAs)
var gaul = ee.FeatureCollection("FAO/GAUL/2015/level2");

// 2. Filter for the 4 specific LGAs that comprise Ogoniland in Rivers State
var ogonilandLGAs = gaul.filter(
  ee.Filter.and(
    ee.Filter.eq('ADM0_NAME', 'Nigeria'),
    ee.Filter.inList('ADM2_NAME', ['Eleme', 'Gokana', 'Khana', 'Tai'])
  )
);

// 3. Merge the internal LGA boundaries to create a single unified AOI
var aoi = ogonilandLGAs.geometry().dissolve();

// 4. Visualization
Map.setCenter(7.4, 4.75, 10);
Map.addLayer(ogonilandLGAs, {color: 'blue', strokeWidth: 1}, 'Individual Ogoniland LGAs (Preview)', false);
Map.addLayer(aoi, {color: 'red', fillColor: '00000000', strokeWidth: 2}, 'Unified Ogoniland AOI');


// Multi-year windows to maximize clear pixel options over the Niger Delta
var start1984 = '1984-01-01'; var end1989 = '1989-12-31';
var start1999 = '1999-01-01'; var end2002 = '2001-12-31';
var start2010 = '2010-01-01'; var end2012 = '2012-12-31';
var start2024 = '2023-10-01'; var end2024 = '2024-04-30';

var l5SR = ee.ImageCollection("LANDSAT/LT05/C02/T1_L2");
var l7SR = ee.ImageCollection("LANDSAT/LE07/C02/T1_L2");
var l8SR = ee.ImageCollection("LANDSAT/LC08/C02/T1_L2");
var l9SR = ee.ImageCollection("LANDSAT/LC09/C02/T1_L2");

// Filter collections with relaxed metadata boundaries to give the median filter more to work with
var col1984 = l5SR.filterBounds(aoi)
                   .filterDate(start1984, end1989)
                   .filter(ee.Filter.lt('CLOUD_COVER', 90));

var col2000 = l7SR.filterBounds(aoi)
                   .filterDate(start1999, end2002)
                   .filter(ee.Filter.calendarRange(10, 4, 'month'))
                   .filter(ee.Filter.lt('CLOUD_COVER', 80));

var col2011 = l7SR.filterBounds(aoi)
                   .filterDate(start2010, end2012)
                   .filter(ee.Filter.calendarRange(10, 4, 'month'))
                   .filter(ee.Filter.lt('CLOUD_COVER', 80));

var col2024 = l8SR.filterBounds(aoi).filterDate(start2024, end2024)
         .merge(l9SR.filterBounds(aoi).filterDate(start2024, end2024))
         .filter(ee.Filter.lt('CLOUD_COVER', 80));

// LANDSAT COLLECTION 2 QA_PIXEL CLOUD & SHADOW MASKING (CORRECTED)

function maskL57SR(image) {
  var qa = image.select('QA_PIXEL');

  // Landsat Collection 2 QA_PIXEL Bit Flags:
  // Bit 3 = Cloud
  // Bit 4 = Cloud Shadow
  var cloudMask = qa.bitwiseAnd(1 << 3).eq(0);
  var cloudShadowMask = qa.bitwiseAnd(1 << 4).eq(0); //
  var mask = cloudMask.and(cloudShadowMask);

  var opticalBands = image.select('SR_B.').multiply(0.0000275).add(-0.2);
  var thermalBands = image.select('ST_B.*').multiply(0.00341802).add(149.0);

  return image.addBands(opticalBands, null, true)
              .addBands(thermalBands, null, true)
              .updateMask(mask);
}

// function for Landsat 8 and 9 (OLI)
function maskL89SR(image) {
  var qa = image.select('QA_PIXEL');

  // Landsat Collection 2 QA_PIXEL Bit Flags:
  // Bit 3 = Cloud
  // Bit 4 = Cloud Shadow
  var mask = qa.bitwiseAnd(1 << 3).eq(0)             // Bit 3: Cloud
               .and(qa.bitwiseAnd(1 << 4).eq(0));   // Bit 4: Cloud Shadow

  var opticalBands = image.select('SR_B.').multiply(0.0000275).add(-0.2);
  var thermalBands = image.select('ST_B.*').multiply(0.00341802).add(149.0);

  return image.addBands(opticalBands, null, true)
              .addBands(thermalBands, null, true)
              .updateMask(mask);
}

// Generate clean Median Composites clipped to Ogoniland
var image1984 = col1984.map(maskL57SR).median().clip(aoi);
var image2000 = col2000.map(maskL57SR).median().clip(aoi);
var image2011 = col2011.map(maskL57SR).median().clip(aoi);
var image2024 = col2024.map(maskL89SR).median().clip(aoi);

// Visualization Setup
var vizParams57 = {bands: ['SR_B3', 'SR_B2', 'SR_B1'], min: 0.0, max: 0.2};
var vizParams89 = {bands: ['SR_B4', 'SR_B3', 'SR_B2'], min: 0.0, max: 0.2};

Map.addLayer(image1984, vizParams57, '1984 Median Composite');
Map.addLayer(image2000, vizParams57, '2000 Median Composite');
Map.addLayer(image2011, vizParams57, '2011 Median Composite');
Map.addLayer(image2024, vizParams89, '2024 Median Composite');

// LULC CLASSIFICATION

function addIndicesL57(image) {
  var ndvi = image.normalizedDifference(['SR_B4', 'SR_B3']).rename('NDVI');
  var ndwi = image.normalizedDifference(['SR_B2', 'SR_B4']).rename('NDWI');
  var nbr = image.normalizedDifference(['SR_B4', 'SR_B7']).rename('NBR');
  return image.addBands([ndvi, ndwi, nbr]);
}

function addIndicesL89(image) {
  var ndvi = image.normalizedDifference(['SR_B5', 'SR_B4']).rename('NDVI');
  var ndwi = image.normalizedDifference(['SR_B3', 'SR_B5']).rename('NDWI');
  var nbr = image.normalizedDifference(['SR_B5', 'SR_B7']).rename('NBR');
  return image.addBands([ndvi, ndwi, nbr]);
}

var final1984 = addIndicesL57(image1984);
var final2000 = addIndicesL57(image2000);
var final2011 = addIndicesL57(image2011);
var final2024 = addIndicesL89(image2024);

var bands57 = ['SR_B1', 'SR_B2', 'SR_B3', 'SR_B4', 'SR_B5', 'SR_B7', 'NDVI', 'NDWI', 'NBR'];
var bands89 = ['SR_B2', 'SR_B3', 'SR_B4', 'SR_B5', 'SR_B6', 'SR_B7', 'NDVI', 'NDWI', 'NBR'];


// STAGE 5: INDEPENDENT MULTI-DECADAL CLASSIFICATION

var lulcPalette = ['#FFD700', '#006400', '#32CD32', '#FF0000', '#0000FF'];

// 1. 2024 RUN
var points2024 = farmland.merge(forest).merge(grassland).merge(builtUp).merge(water).filter(ee.Filter.notNull(['landcover']));
var features2024 = final2024.sampleRegions({collection: points2024, properties: ['landcover'], scale: 30});
var classifier2024 = ee.Classifier.smileRandomForest(100).train({features: features2024, classProperty: 'landcover', inputProperties: bands89});
var classified2024 = final2024.classify(classifier2024);
Map.addLayer(classified2024, {min: 1, max: 5, palette: lulcPalette}, '2024 LULC Map');

// 2. 2011 RUN
var points2011 = farmland_2011.merge(forest_2011).merge(grassland_2011).merge(builtUp_2011).merge(water_2011).filter(ee.Filter.notNull(['landcover']));
var features2011 = final2011.sampleRegions({collection: points2011, properties: ['landcover'], scale: 30});
var classifier2011 = ee.Classifier.smileRandomForest(100).train({features: features2011, classProperty: 'landcover', inputProperties: bands57});
var classified2011 = final2011.classify(classifier2011);
Map.addLayer(classified2011, {min: 1, max: 5, palette: lulcPalette}, '2011 LULC Map', false);

// 3. 2000 RUN
var points2000 = farmland_2000.merge(forest_2000).merge(grassland_2000).merge(builtUp_2000).merge(water_2000).filter(ee.Filter.notNull(['landcover']));
var features2000 = final2000.sampleRegions({collection: points2000, properties: ['landcover'], scale: 30});
var classifier2000 = ee.Classifier.smileRandomForest(100).train({features: features2000, classProperty: 'landcover', inputProperties: bands57});
var classified2000 = final2000.classify(classifier2000);
Map.addLayer(classified2000, {min: 1, max: 5, palette: lulcPalette}, '2000 LULC Map', false);

// 4. 1984 RUN
var points1984 = farmland_1984.merge(forest_1984).merge(grassland_1986).merge(builtUp_1984).merge(water_1984).filter(ee.Filter.notNull(['landcover']));
var features1984 = final1984.sampleRegions({collection: points1984, properties: ['landcover'], scale: 30});
var classifier1984 = ee.Classifier.smileRandomForest(100).train({features: features1984, classProperty: 'landcover', inputProperties: bands57});
var classified1984 = final1984.classify(classifier1984);
Map.addLayer(classified1984, {min: 1, max: 5, palette: lulcPalette}, '1984 LULC Map', false);

// =========================================================================
// DATA DISTRIBUTION AUDIT TOOL
// =========================================================================
print('--- 1984 POST-SAMPLING SYSTEM AUDIT ---');
var classCounts = features1984.aggregate_histogram('landcover');
print('Surviving Samples per Class ID (1=Farm, 2=Forest, 3=Grass, 4=Urban, 5=Water):', classCounts);

// =========================================================================
print('--- QUANTITATIVE AREA ANALYSIS (KM²) ---');

var calculateClassAreas = function(classifiedImage, yearString) {
  // Generate the pixel area layer in square kilometers
  var areaImage = ee.Image.pixelArea().divide(1000000);

  // STITCH BANDS
  var doubleBand = areaImage.addBands(classifiedImage);

  // Run the reduction over the Ogoniland boundary
  var areas = doubleBand.reduceRegion({
    reducer: ee.Reducer.sum().group({
      groupField: 1,
      groupName: 'class',
    }),
    geometry: aoi,
    scale: 30,
    maxPixels: 1e9
  });

  print('LULC Areas for ' + yearString + ':', areas.get('groups'));
};

// Execute the final fixed run
calculateClassAreas(classified1984, '1984');
calculateClassAreas(classified2000, '2000');
calculateClassAreas(classified2011, '2011');
calculateClassAreas(classified2024, '2024');


// ADVANCED ACCURACY ASSESSMENT (PRODUCER & USER ACCURACIES) - ALL EPOCHS
print('--- CLASS-LEVEL ACCURACY ANALYSIS ---');

var runAdvancedAccuracy = function(points, finalImage, bands, year) {
  var withRandom = points.randomColumn('random');
  var trainingPartition = withRandom.filter(ee.Filter.lt('random', 0.8));
  var testingPartition = withRandom.filter(ee.Filter.gte('random', 0.8));

  var trainFeatures = finalImage.sampleRegions({
    collection: trainingPartition,
    properties: ['landcover'],
    scale: 30
  });

  var classifier = ee.Classifier.smileRandomForest(100).train({
    features: trainFeatures,
    classProperty: 'landcover',
    inputProperties: bands
  });

  var testFeatures = finalImage.sampleRegions({
    collection: testingPartition,
    properties: ['landcover'],
    scale: 30
  });

  var validated = testFeatures.classify(classifier);
  var errorMatrix = validated.errorMatrix('landcover', 'classification');

  print('============================================');
  print('📊 METRICS FOR YEAR: ' + year);
  print('============================================');
  print('Raw Error Matrix Grid:', errorMatrix);
  print('Overall Accuracy:', errorMatrix.accuracy());
  print('Kappa Coefficient:', errorMatrix.kappa());

  print('Producer Accuracy per Class (1=Farm, 2=Forest, 3=Grass, 4=Urban, 5=Water):', errorMatrix.producersAccuracy());
  print('User Accuracy per Class (1=Farm, 2=Forest, 3=Grass, 4=Urban, 5=Water):', errorMatrix.consumersAccuracy());
};

// Execute across all four remote sensing epochs
runAdvancedAccuracy(points1984, final1984, bands57, '1984');
runAdvancedAccuracy(points2000, final2000, bands57, '2000');
runAdvancedAccuracy(points2011, final2011, bands57, '2011');
runAdvancedAccuracy(points2024, final2024, bands89, '2024');

// POST-CLASSIFICATION CHANGE DETECTION (TRANSITION MATRIX)

print('--- Change Transition (1984 -> 2024) ---');

// 1. Run the combination math: (1984 * 10) + 2024
var transitionImage = classified1984.multiply(10).add(classified2024);

// 2. Sum up the area of each unique transition code in square kilometers
var transitionArea = ee.Image.pixelArea().divide(1000000)
  .addBands(transitionImage)
  .reduceRegion({
    reducer: ee.Reducer.sum().group({
      groupField: 1,
      groupName: 'trajectory'
    }),
    geometry: aoi,
    scale: 30,
    maxPixels: 1e9
  });

print('Raw Trajectory Areas (Square Km):', transitionArea.get('groups'));

// =========================================================================
// STAGE 6: GEOTIFF EXPORTS TO GOOGLE DRIVE
// =========================================================================

// 1. Export Epoch 1 Map (1984–1986 Baseline)
Export.image.toDrive({
  image: classified1984,
  description: 'Ogoniland_LULC_1984_1986',
  folder: 'Ogoniland_LULC_Project',
  scale: 30, // Landsat native spatial resolution (30 meters)
  region: aoi, // Clips precisely to your unified Ogoniland boundary
  crs: 'EPSG:32632', // UTM Zone 32N / WGS 84 Projection
  maxPixels: 1e9
});

// 2. Export Epoch 2 Map (1999–2002)
Export.image.toDrive({
  image: classified2000,
  description: 'Ogoniland_LULC_1999_2002',
  folder: 'Ogoniland_LULC_Project',
  scale: 30,
  region: aoi,
  crs: 'EPSG:32632',
  maxPixels: 1e9
});

// 3. Export Epoch 3 Map (2010–2012)
Export.image.toDrive({
  image: classified2011,
  description: 'Ogoniland_LULC_2010_2012',
  folder: 'Ogoniland_LULC_Project',
  scale: 30,
  region: aoi,
  crs: 'EPSG:32632',
  maxPixels: 1e9
});

// 4. Export Epoch 4 Map (2023–2024 Current)
Export.image.toDrive({
  image: classified2024,
  description: 'Ogoniland_LULC_2023_2024',
  folder: 'Ogoniland_LULC_Project',
  scale: 30,
  region: aoi,
  crs: 'EPSG:32632',
  maxPixels: 1e9
});

// Export all training samples as one GeoJSON
var tag = function(fc, epoch) {
  return fc.map(function(f) { return f.set('epoch', epoch); });
};
var allSamples = tag(points1984, '1984')
  .merge(tag(points2000, '2000'))
  .merge(tag(points2011, '2011'))
  .merge(tag(points2024, '2024'));

print('Samples per epoch:', allSamples.aggregate_histogram('epoch'));

Export.table.toDrive({
  collection: allSamples,
  description: 'Ogoniland_training_samples',
  folder: 'Ogoniland_LULC_Project',
  fileFormat: 'GeoJSON'
});
