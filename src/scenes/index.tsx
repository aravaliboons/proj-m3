import React from 'react';
import {SceneProps} from '../types';
import {Bullets, Formula, Hook, Outro} from './TextScenes';
import {Bars, Table} from './DataScenes';
import {FreezingDemo} from './FreezingDemo';
import {Dissolve, Henry} from './SolutionScenes';
import {Bends, HeatBeaker, SodaBottle} from './HenryShortScenes';
import {RaoultGraph, SurfaceCompare, VapourEquilibrium} from './VapourScenes';
import {VpCurves} from './ColligativeScenes';
import {CellTonicity, OsmosisTank, Particles} from './OsmosisScenes';
import {DaniellCell, SHECell, ZincPot} from './ElectroScenes';
import {Corrosion, Electrolysis, FuelCell, LambdaGraph, LeadBattery} from './ElectroScenes2';
import {Collision, ConcTime, EnergyProfile, HalfLife, LinePlot, Maxwell} from './KineticsScenes';
import {DBox, Ladder, Lattice, Oxoanion, Swatch, Titration} from './BlockScenes';
import {Sn2, Sn1, Ring, Ozone, Bottles, GasFlask, Tubes, HBond, Pathway, NuAdd} from './OrganicScenes';
import {Complex, Hybrid, Split, Synergic} from './CoordScenes';
import {Planet, Sky, Wetting} from './GeneralScenes';
import {Mcq} from './QuizScenes';
import {BarMagnet, Bird, Bridge, CircleMotion, Displacement, Domains, EMWave, Generator, Optics, WaveOptics, Photoelectric, Spectrum, Induction, Phasor, Transformer, Galvanometer, ParallelWires, Oersted, Solenoid, CapCombo, Capacitor, CellCircuit, Graph, Junction, Comb, Coulomb, Drift, DipoleTorque, Equipotential, FieldLines, Flux, Rubbing, Shell, Slab, Superpose} from './PhysicsScenes';

// Register every scene type here. A script's scene "type" must match a key.
export const SCENES: Record<string, React.FC<SceneProps>> = {
  hook: Hook,
  mcq: Mcq,
  bullets: Bullets,
  formula: Formula,
  bars: Bars,
  table: Table,
  outro: Outro,
  freezing: FreezingDemo,
  dissolve: Dissolve,
  henry: Henry,
  heatbeaker: HeatBeaker,
  soda: SodaBottle,
  bends: Bends,
  vapour: VapourEquilibrium,
  raoult: RaoultGraph,
  surface: SurfaceCompare,
  vpcurves: VpCurves,
  osmosis: OsmosisTank,
  cells: CellTonicity,
  particles: Particles,
  daniell: DaniellCell,
  she: SHECell,
  zincpot: ZincPot,
  lambda: LambdaGraph,
  electrolysis: Electrolysis,
  leadbattery: LeadBattery,
  fuelcell: FuelCell,
  corrosion: Corrosion,
  conctime: ConcTime,
  lineplot: LinePlot,
  halflife: HalfLife,
  energy: EnergyProfile,
  maxwell: Maxwell,
  collision: Collision,
  dbox: DBox,
  swatch: Swatch,
  titration: Titration,
  lattice: Lattice,
  ladder: Ladder,
  oxoanion: Oxoanion,
  complex: Complex,
  split: Split,
  hybrid: Hybrid,
  synergic: Synergic,
  sn2: Sn2,
  sn1: Sn1,
  ring: Ring,
  ozone: Ozone,
  bottles: Bottles,
  gasflask: GasFlask,
  tubes: Tubes,
  hbond: HBond,
  pathway: Pathway,
  nuadd: NuAdd,
  sky: Sky,
  rubbing: Rubbing,
  coulomb: Coulomb,
  comb: Comb,
  fieldlines: FieldLines,
  dipoletorque: DipoleTorque,
  flux: Flux,
  shell: Shell,
  equipotential: Equipotential,
  slab: Slab,
  bird: Bird,
  capacitor: Capacitor,
  capcombo: CapCombo,
  drift: Drift,
  graph: Graph,
  cellcircuit: CellCircuit,
  junction: Junction,
  bridge: Bridge,
  oersted: Oersted,
  solenoid: Solenoid,
  circlemotion: CircleMotion,
  parallelwires: ParallelWires,
  galvanometer: Galvanometer,
  barmagnet: BarMagnet,
  domains: Domains,
  induction: Induction,
  phasor: Phasor,
  generator: Generator,
  transformer: Transformer,
  displacement: Displacement,
  emwave: EMWave,
  spectrum: Spectrum,
  optics: Optics,
  waveoptics: WaveOptics,
  photoelectric: Photoelectric,
  superpose: Superpose,
  wetting: Wetting,
  planet: Planet,
};
