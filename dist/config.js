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
  price:{value:'₹7 crore',label:'Illustrative concept price'},
  raceQuotes:{
    1:'Five lights. One heartbeat.',
    2:'Slow hands make fast laps.',
    3:'Let them learn your taillights.',
    5:'Pick a colour they’ll remember.',
    7:'The clock stops. The chase doesn’t.'
  },
  profile:{
    name:'Tiru Venkatesh',
    rows:[
      ['Role','AI Engineer'],
      ['Founder','OPAI','https://opai.live/'],
      ['Tech reels','@lockintiru','https://www.instagram.com/lockintiru/'],
      ['Degree','B.Tech · Computer Science'],
      ['College','JNTU Narasaraopeta'],
      ['Focus','AI agents & computer vision'],
      ['GitHub','tiru-venkatesh','https://github.com/tiru-venkatesh']
    ]
  }
}
const car=window.VELOCITY.model
car.file='car.glb'
car.rotation=[0,180,0]
Object.assign(car.parts,{wheels:['tread*'],lights:['Headlight_*'],rear:['tail_lights','run_lights'],aero:['rear_black_something','Carbon_fiber'],leather:['Material.009','Interior_2.001'],metal:['rim.*','chrome*']})
window.VELOCITY.paint=[['Rosso','#c20c08'],['Bianco','#e1ded7'],['Giallo','#ffad00'],['Blu','#1558bb'],['Nero','#252731']]
car.lite='lite.glb'
car.details='details.bin'
car.motion='motion.glb'
