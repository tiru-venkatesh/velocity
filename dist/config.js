// Edit this file only. Model coordinates after rotation: +Y up, +Z nose, +X driver's left.
window.VELOCITY = {
  model: {
    file: '', // e.g. models/car.glb or models/car.obj
    mtl: '', // optional, e.g. models/car.mtl
    textures: '', // relative directory e.g. models/textures/ (defaults to MTL folder)
    rotation: [0,0,0], // XYZ degrees
    scale: 1, // multiplier after auto-fit to 4.7 units
    driverSide: 1, // use -1 for right-hand drive
    placeholder: 'models/stand-in.glb',
    // Case-insensitive names, * wildcard. Specific node names take priority over material names.
    parts: {
      body:['body','bodywork','paint','carpaint*','car_paint*','exterior_paint'],
      window:['DriverWindow','window_fl','driver_window','glass_driver'],
      glass:['glass*','windshield*','windscreen*','windows'],
      wheels:['Rubber*','wheel*','tyre*','tire*'],
      lights:['Headlight*','headlamp*','drl*'], rear:['taillamp*','taillight*'],
      aero:['carbon','spoiler*','diffuser*','splitter*','wing'],
      steering:['Interior_Steering','steering*','volant*'],
      cluster:['Interior_Cluster','cluster','instrument_cluster','gauge_screen'],
      leather:['leather*','seat*'],metal:['aluminium*','brushed*','alloy*','chrome*'],
      ambient:['ambient*','Interior_Ambient'], interior:['Interior_*','dash*','cockpit*']
    }
  },
  paint:[['Graphite','#383e46'],['Ember','#e34b20'],['Glacier','#dadad5'],['Atlantic','#154471'],['Juniper','#1e5646']],
  specs:[
    ['Top speed',342,'km/h'],['0–100 km/h',2.7,'s'],['Power',780,'hp'],
    ['Torque',810,'Nm'],['Weight',1460,'kg'],['Drivetrain','AWD','']
  ]
}
