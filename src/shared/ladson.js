/* Wind-tunnel test of the NACA 0012: C. L. Ladson, NASA TM 4074 (1988), Reynolds number 6 million, M = 0.15, transition fixed with
   120 grit, as given by NASA's Turbulence Modeling Resource (file CLCD_Ladson_expdata.dat). [α in degrees, cl, cd]
   LADSON.all has all 18 points of the file. The file has two points at an angle of almost zero, −0.01° and +0.01°. The fits of the
   sections on data-driven methods take one point for each angle: LADSON has 17, without the one at +0.01°. */
const LADSON = (all => Object.assign(all.filter(q => q[0] !== 0.01), { all }))([[-4.01, -0.4466, 0.00843], [-2.12, -0.2425, 0.00789], [-0.01, -0.0120, 0.00811], [0.01, -0.0122, 0.00804], [2.15, 0.2236, 0.00823], [4.11, 0.4397, 0.00879], [6.01, 0.6487, 0.00842], [8.08, 0.8701, 0.00995], [10.10, 1.0775, 0.01175], [11.23, 1.1849, 0.01248], [12.13, 1.2720, 0.01282], [13.26, 1.3699, 0.01408], [14.30, 1.4571, 0.01628], [15.27, 1.5280, 0.01790], [16.16, 1.5838, 0.02093], [17.24, 1.6347, 0.02519], [18.18, 1.1886, 0.25194], [19.25, 1.1888, 0.28015]]);
if (typeof module !== 'undefined') module.exports = LADSON;
