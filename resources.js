// Resources menu: every clause and formula this program uses, in our own words.
// how: text = compared with the published law; toc = clause number and title compared with a published table of contents or official extract;
//      summary = value from a published summary; open = not compared with a source; own = choice of this program or plain mechanics.
const RESOURCES=(()=>{
const HOW={text:['Checked with the published law','ok'],toc:['Clause number checked','ok'],summary:['Value from a published summary','mid'],open:['Not checked against the standard','warn'],own:['Mechanics or a choice of this program','mid']};
// [what it covers, clause, formula or value, how the program uses it, how it was checked]
const G=[
{id:'platform',t:'Mobile platform: overturning and wheel reactions',n:'Plain mechanics, the same for every standard. The standard gives the loads and the factors.',r:[
 ['Factor of safety against overturning','–','FS = M<sub>st</sub> ÷ M<sub>ot</sub><br>M<sub>st</sub> = W·a + P·b<br>M<sub>ot</sub> = H·z + wind + floor inclination<br>M<sub>R</sub> = M<sub>st</sub> − M<sub>ot</sub>','M<sub>st</sub> is the resisting moment, M<sub>ot</sub> the overturning moment and M<sub>R</sub> the resultant moment. Checked about every line between the outer wheels, in use and empty. W is the self-weight, a its distance to the overturning axis, P the vertical edge load, b its distance, H the horizontal force and z its height.','own'],
 ['Limiting horizontal force','–','H<sub>max</sub> = (M<sub>st</sub> − M<sub>ot</sub> without H) ÷ z','Shown for each direction and in the curve against the height to width ratio.','own'],
 ['Loads you place','–','M<sub>ot</sub> = Σ F<sub>h</sub>·z + Σ F<sub>v</sub>·(distance outside the overturning axis)','Checked apart from the horizontal force of the standard. A load that adds to the resisting moment is ignored.','own'],
 ['Wheel reaction','–','R<sub>i</sub> = V ÷ n + V·e<sub>x</sub>·x<sub>i</sub> ÷ Σx² + V·e<sub>y</sub>·y<sub>i</sub> ÷ Σy²','Rigid frame on a level floor. x and y are measured from the middle of the wheels. A wheel that would lift is left out and the rest are calculated again.','own'],
 ['Uneven floor, one wheel unloaded','–','R<sub>u</sub> = V<sub>max</sub> ÷ (n − 1)','One wheel carries nothing. The larger of R and R<sub>u</sub> sets the wheel.','own'],
 ['Wheel capacity','–','C = R x safety factor ÷ 9.81','The safety factor is 1.25 unless you change it. Ask the wheel supplier for the rating and the brake.','own'],
 ['Braking force per wheel and floor friction','–','F = H<sub>total</sub> ÷ n, μ = H<sub>total</sub> ÷ (W + P)','All brakes on.','own'],
 ['Rated load','–','Highest load that passes overturning, wheels and frame','In steps of 10 kg, up to the limit in the standard.','own']]},
{id:'EN131',t:'EN 131-7: mobile ladders with platform',n:'EN 131-7:2013. The clause numbers and titles were compared with the published table of contents. The text of the clauses was not available.',r:[
 ['Stability test','6.7','300 N horizontal force at the platform edge with 750 N down<br>FS ≥ 1.5 in use, 1.3 empty','The forces are from a published summary. The standard asks for a test. This program calculates it instead, and the two factors are assumed.','summary'],
 ['Rated load','6.4','150 kg in total, one person','Used as the highest rated load.','summary'],
 ['Platform size','5.3','Height up to 5 m, area up to 1 m², sides 400 to 1000 mm','Shown under Dimensional limits in the standard.','summary'],
 ['Guardrails and middle rails','5.6','Height 950 to 1100 mm','Shown under Dimensional limits in the standard. The 0.3 kN push is assumed.','summary'],
 ['Handrail test','6.6','–','Test for side handrails. The program checks the rails by calculation.','toc'],
 ['Wheels and castors','5.5','–','The program gives the reaction of each wheel. Check the other wheel rules in the standard.','toc'],
 ['Ballast and stabilisers','4.4, 4.5','–','The program suggests ballast or a wider base when overturning fails.','toc']]},
{id:'EN1004',t:'EN 1004-1: mobile access towers',n:'EN 1004-1:2020. The clause numbers were compared with the official extract. The program still uses stability factors from the 2004 edition.',r:[
 ['Load classes','4.1, 8.2','Class 2: 1.5 kN/m²<br>Class 3: 2.0 kN/m²','Used as the live load. Class 3 is filled in.','toc'],
 ['Greatest height','1','12 m indoors, 8 m outdoors','Shown under Dimensional limits in the standard. The outdoor limit is used when you enter wind.','toc'],
 ['Positional stability','9.4','FS ≥ 1.5 in use, 1.3 empty<br>300 N horizontal force, 1% slope','Clause number from the 2020 edition. The values are from the 2004 edition, so compare them with your copy.','open'],
 ['Wind','Introduction','0.1 kN/m² for free-standing towers','Enter it as the wind load when you need it. The program starts with 0, for indoor use.','toc'],
 ['Side protection','7.4','Guardrail at least 1000 mm','Shown under Dimensional limits in the standard.','open'],
 ['Castor wheels','7.5','–','The program gives the reaction of each wheel.','toc']]},
{id:'EN14122',t:'EN ISO 14122: access to machinery',n:'Parts 2 and 3, 2016. It covers access fixed to a machine. It has no overturning or wheel rule, so the program uses the EN 1004 horizontal force and factors there. The clause numbers were compared with the published tables of contents.',r:[
 ['Platform loads','Part 2, 4.2.5','2 kN/m² on the structure<br>1.5 kN on 200 x 200 mm','Used as the live load and the concentrated load.','summary'],
 ['Floor deflection','Part 2, 4.2.5','≤ span ÷ 200','Used as the deck beam limit for every standard.','summary'],
 ['Width of platforms and walkways','Part 2, 4.2.2','600 mm at least, 800 mm preferred','Shown under Dimensional limits in the standard.','summary'],
 ['Guard-rail','Part 3, 7.1','Height at least 1100 mm, toe plate at least 100 mm','Shown under Dimensional limits in the standard.','open'],
 ['Guard-rail strength','Part 3, 8.2','300 N/m, factor 1.75, deflection ≤ 30 mm','Used as a line load, and as 0.45 kN on a post for posts 1500 mm apart.','open'],
 ['Stairs','Part 3, 5','Slope 20° to 45°','Shown under Dimensional limits in the standard.','open'],
 ['Step ladders','Part 3, 6','Slope over 45° and up to 75°','Shown under Dimensional limits in the standard.','open']]},
{id:'OSHA',t:'OSHA 29 CFR 1910: mobile ladder stand platforms',n:'United States law, free to read at ecfr.gov. These clauses were compared with the published regulation.',r:[
 ['Strength','1910.23(e)(1)(iii)','Capacity ≥ 4 x the intended load','Load factor 4 on the live load for the frame, and 4 on the wheels.','text'],
 ['Height against base','1910.23(e)(1)(vi)','Height ≤ 4 x the shortest base side','A taller one needs outriggers, counterweights or similar. Shown under Dimensional limits in the standard.','text'],
 ['Step width','1910.23(e)(1)(i)','At least 16 in (406 mm)','Shown under Dimensional limits in the standard.','text'],
 ['Movement in use','1910.23(e)(1)(vii), (viii)','Wheels must be held, and nobody rides','The program assumes that all brakes are on.','text'],
 ['Stair slope and steps','1910.23(e)(2)(i), (e)(3)(i)','Slope ≤ 60°, rise ≤ 10 in (254 mm), depth ≥ 7 in (178 mm)','The slope is checked. Check the rise and depth of the steps yourself.','text'],
 ['Platform rails','1910.23(e)(3)(ii), (iii)','4 to 10 ft: handrail at least 36 in (914 mm) and midrail<br>Over 10 ft: guardrail and toeboard','Shown under Dimensional limits in the standard.','text'],
 ['Guardrail','1910.29(b)(1), (3), (5)','Height 42 in ± 3 in (1067 ± 76 mm)<br>200 lb (890 N) on the top rail, 150 lb (667 N) on the midrail','890 N is used as the guardrail horizontal load and vertical load. The midrail load is not checked.','text'],
 ['Toeboard','1910.29(k)(1)','At least 3.5 in (89 mm) high, 50 lb (222 N)','Not checked by the program.','text'],
 ['Overturning','–','FS ≥ 1.5 in use, 1.3 empty','OSHA gives no horizontal force for this. The factors and the 890 N horizontal force are assumed. ANSI A14.7 has its own tests, which are not included.','own']]},
{id:'AS1657',t:'AS 1657: platforms, walkways and stairs',n:'Australia and New Zealand. No clause numbers are given, because no source for them was available. The platform and guardrail values are from published guides.',r:[
 ['Platform load','–','2.5 kPa, 1.1 kN concentrated load','Used as the live load and the concentrated load.','summary'],
 ['Guardrail load','–','600 N, or 0.35 kN/m','Used outward and downward.','summary'],
 ['Guardrail deflection','–','≤ 100 mm','Used as the deflection limit.','summary'],
 ['Guardrail height','–','At least 900 mm','Shown under Dimensional limits in the standard.','summary'],
 ['Overturning','–','FS ≥ 1.5 in use, 1.3 empty','AS 1657 covers fixed platforms, so these factors are assumed.','own']]},
{id:'loads',t:'Load combinations: EN 1990 and ASCE 7',n:'Factors put on the loads before the member strength check.',r:[
 ['Eurocode','EN 1990, 6.4.3.2, expression 6.10','1.35·G + 1.5·Q','Used with Eurocode strength. EN ISO 14122 uses 1.75 on the guardrail.','open'],
 ['United States','ASCE 7, 2.3','1.2·D + 1.6·L','Used with AISC and AISI. Where the platform standard asks for more, such as OSHA with 4, the higher factor is used.','summary']]},
{id:'EC3',t:'Eurocode 3, EN 1993-1-1: tube members in steel',n:'2005 edition. The clause numbers and titles were compared with the official table of contents. National Annex values can differ.',r:[
 ['Stress in the section','6.2.1','√(σ² + 3τ²) ≤ f<sub>y</sub> ÷ γ<sub>M0</sub>','Elastic check at nine or more points along each member.','toc'],
 ['Direct stress','6.2.3 to 6.2.5, 6.2.9','σ = N ÷ A + M ÷ W<sub>el</sub>','Elastic section modulus, so no plastic strength is used.','toc'],
 ['Shear and torsion','6.2.6, 6.2.7','τ = 2V ÷ A + T ÷ W<sub>t</sub>','Peak shear stress of a round tube, on the safe side for the combined check.','toc'],
 ['Buckling of a member','6.3.1','N<sub>cr</sub> = π²EI ÷ L², λ = √(A·f<sub>y</sub> ÷ N<sub>cr</sub>)<br>Φ = 0.5·(1 + α(λ − 0.2) + λ²)<br>χ = 1 ÷ (Φ + √(Φ² − λ²)) ≤ 1','Curve c with α = 0.49, for cold-formed tubes. The buckling length is the full length between joints.','toc'],
 ['Bending with compression','6.3.3','N ÷ (χ·A·f<sub>d</sub>) + M ÷ ((1 − N/N<sub>cr</sub>)·W·f<sub>d</sub>) ≤ 1','A simpler form than the full rule in the standard, with the largest moment along the member.','toc'],
 ['Sway of the whole frame','5.2.1, 5.2.2','α<sub>cr</sub> ≥ 10: no increase<br>otherwise moments x 1 ÷ (1 − 1/α<sub>cr</sub>)','α<sub>cr</sub> comes from a buckling analysis of the 3D frame.','toc'],
 ['Deflection','7.2.1','≤ span ÷ 200','The standard leaves the limit to the project. This one is from EN ISO 14122-2.','toc']]},
{id:'EC9',t:'Eurocode 9, EN 1999-1-1: aluminium tubes',n:'2007 edition. The clause numbers were compared with a published guide by the European aluminium industry.',r:[
 ['Partial factor for material (γM)','6.1.3','γ<sub>M1</sub> = 1.1','The program uses at least 1.1 for aluminium, also when the platform standard says 1.0.','summary'],
 ['Strength beside welds','6.1.6','Reduced strength in the heat affected zone','For welded frames the lower strength is used for the whole member: 125 N/mm² for 6082-T6 and 115 for 6061-T6.','summary'],
 ['Section strength','6.2.3 to 6.2.5, 6.2.9','√(σ² + 3τ²) ≤ f<sub>o</sub> ÷ γ<sub>M1</sub>','Elastic, the same way as for steel.','summary'],
 ['Buckling','6.3.1','χ as for steel, with α = 0.32 and λ − 0.1','More cautious than buckling class A, which fits T6 tubes (α = 0.20 and 0.10).','open'],
 ['Bending with compression','6.3.3','The same form as for steel','Simpler than the full rule in the standard.','summary']]},
{id:'AISC',t:'AISC 360: structural steel tubes, LRFD',n:'The clause numbers were compared with the free 2016 edition. The member chapters have the same numbers in the 2022 edition.',r:[
 ['Wall thickness','B4.2','t = 0.93 x nominal','For electric resistance welded tubes.','toc'],
 ['Tension','D2','φP<sub>n</sub> = 0.9·F<sub>y</sub>·A','Yielding only. Holes are not included.','toc'],
 ['Compression','E3','F<sub>e</sub> = π²E ÷ (L/r)²<br>F<sub>n</sub> = 0.658<sup>Fy/Fe</sup>·F<sub>y</sub> when F<sub>y</sub>/F<sub>e</sub> ≤ 2.25, otherwise 0.877·F<sub>e</sub><br>φ = 0.9','The length is the full length between joints.','toc'],
 ['Thin walls in compression','E7','Effective area A<sub>e</sub>','E7.1 for square tubes and E7.2 for round tubes.','toc'],
 ['Bending, square tubes','F7','φM<sub>n</sub> = 0.9·F<sub>y</sub>·Z, less for thin walls','Yielding and flange local buckling.','toc'],
 ['Bending, round tubes','F8','φM<sub>n</sub> = 0.9·F<sub>y</sub>·Z, less for thin walls','Yielding and local buckling.','toc'],
 ['Shear','G4, G5','V<sub>n</sub> = 0.6·F<sub>y</sub>·A<sub>w</sub>, with A<sub>w</sub> = A/2 for round tubes','φ = 0.9.','toc'],
 ['Bending with axial force','H1','P/P<sub>c</sub> ≥ 0.2: P/P<sub>c</sub> + 8/9·M/M<sub>c</sub> ≤ 1<br>otherwise P/(2P<sub>c</sub>) + M/M<sub>c</sub> ≤ 1','Checked along each member.','toc'],
 ['Torsion and shear','H3.1, H3.2','(P and M terms) + (V/V<sub>c</sub> + T/T<sub>c</sub>)² ≤ 1','Always added, also when the torsion is small.','toc'],
 ['Second-order effects','C2, Appendix 8','B<sub>1</sub> = 1 ÷ (1 − P/P<sub>e</sub>)<br>frame factor with 0.8 of the stiffness','The moments are always increased.','toc']]},
{id:'AISI',t:'AISI S100: cold-formed steel tubes, LRFD',n:'S100-16, reaffirmed 2020, free from the American Iron and Steel Institute. The clause numbers were compared with its contents where they could be read.',r:[
 ['Tension','D2','φT<sub>n</sub> = 0.9·F<sub>y</sub>·A','Yielding of the full section.','toc'],
 ['Compression','E2','Same curve as AISC E3, φ = 0.85','The length is the full length between joints.','toc'],
 ['Local buckling, round tubes','E3.1.1.1','A<sub>e</sub> = A<sub>o</sub> + R·(A − A<sub>o</sub>)<br>A<sub>o</sub> = (0.037·E/(F<sub>y</sub>·D/t) + 0.667)·A','Up to D/t = 0.441·E/F<sub>y</sub>.','toc'],
 ['Local buckling, square tubes','E3.1, Appendix 1','ρ = (1 − 0.22/λ) ÷ λ when λ > 0.673','Effective width of the flat sides, k = 4.','open'],
 ['Bending, round tubes','F2.3','F<sub>n</sub> = 1.25·F<sub>y</sub> for thick walls, less for thin walls, φ = 0.95','Elastic section modulus.','toc'],
 ['Bending, square tubes','F3','M<sub>n</sub> = S·F<sub>y</sub>, less for thin walls, φ = 0.9','No gain from plastic bending is used.','open'],
 ['Shear','G2','V<sub>n</sub> = 0.6·F<sub>y</sub>·A<sub>w</sub>, less for thin walls, φ = 0.95','','toc'],
 ['Bending with axial force','H1','P/P<sub>c</sub> + M/M<sub>c</sub> ≤ 1','With the moment factor 1 ÷ (1 − P/P<sub>e</sub>).','toc'],
 ['Torsion','H4','–','The standard has its own rule in H4. The program adds torsion the way AISC H3.2 does.','toc']]},
{id:'EC38',t:'Eurocode 3, EN 1993-1-8: bolted steel connection',n:'2005 edition. The clause numbers and titles were compared with the official table of contents, except the tables.',r:[
 ['Bolt tension','Table 3.4','F<sub>t,Rd</sub> = 0.9·f<sub>ub</sub>·A<sub>s</sub> ÷ γ<sub>M2</sub>','For the worst bolt.','summary'],
 ['Punching','Table 3.4','B<sub>p,Rd</sub> = 0.6·π·d<sub>m</sub>·t·f<sub>u</sub> ÷ γ<sub>M2</sub>','Through the end plate or the support.','open'],
 ['Bolt shear','Table 3.4, 6.2.2(2)','F<sub>v,Rd</sub> = α<sub>v</sub>·f<sub>ub</sub>·A<sub>s</sub> ÷ γ<sub>M2</sub>','Bolts in tension keep 0.4/1.4 of their shear strength.','toc'],
 ['Bearing','Table 3.4, 3.7','F<sub>b,Rd</sub> = k<sub>1</sub>·α<sub>b</sub>·f<sub>u</sub>·d·t ÷ γ<sub>M2</sub>','The group is the sum of the bolts.','toc'],
 ['End plate in bending','6.2.4, 6.2.6.5','T-stub: 4M<sub>pl</sub>/m, or (2M<sub>pl</sub> + n·ΣF<sub>t</sub>) ÷ (m + n), or ΣF<sub>t</sub>','The lowest of the three ways to fail, for each row and each group of rows.','summary'],
 ['Beam web in tension','6.2.6.8','l<sub>eff</sub>·t<sub>w</sub>·f<sub>y</sub> ÷ γ<sub>M0</sub>','','summary'],
 ['Beam flange in compression','6.2.6.7','M<sub>c,Rd</sub> ÷ (h − t<sub>f</sub>)','','summary'],
 ['Beam shear','EN 1993-1-1, 6.2.6','h<sub>w</sub>·t<sub>w</sub>·f<sub>y</sub> ÷ (√3·γ<sub>M0</sub>)','','toc'],
 ['Beam under tension and moment','EN 1993-1-1, 6.2.1(7)','N/N<sub>Rd</sub> + M/M<sub>Rd</sub> ≤ 1','','toc'],
 ['Fillet welds','4.5.3.3','f<sub>u</sub> ÷ (√3·β<sub>w</sub>·γ<sub>M2</sub>) on the throat','The simplified method. The least throat of 3 mm is from 4.5.2.','toc'],
 ['Spacing and edges','3.5, Table 3.3','e ≥ 1.2·d<sub>0</sub>, p<sub>1</sub> ≥ 2.2·d<sub>0</sub>, p<sub>2</sub> ≥ 2.4·d<sub>0</sub>','Shown as warnings.','toc']]},
{id:'AISCb',t:'AISC 360: bolted steel connection, LRFD',n:'Bolt clause numbers are from the 2022 edition. The 2016 edition has J3.6 for J3.7, J3.7 for J3.8, and J3.10 for J3.11.',r:[
 ['Bolt shear','J3.7','φR<sub>n</sub> = 0.75·F<sub>nv</sub>·A<sub>b</sub>','Threads in the shear plane.','toc'],
 ['Tension with shear','J3.8','F′<sub>nt</sub> = 1.3·F<sub>nt</sub> − F<sub>nt</sub>·f<sub>rv</sub> ÷ (φF<sub>nv</sub>) ≤ F<sub>nt</sub>','','toc'],
 ['Bearing and tear-out','J3.11','φR<sub>n</sub> = 0.75 x lower of 2.4·d·t·F<sub>u</sub> and 1.2·l<sub>c</sub>·t·F<sub>u</sub>','For the end plate and the support.','toc'],
 ['Prying of the end plate','Manual, Part 9','t<sub>c</sub> = √(4B·b′ ÷ (φ·p·F<sub>u</sub>))','The bolt strength is reduced when the plate is thinner than t<sub>c</sub>.','open'],
 ['Beam web in tension','J4.1','φR<sub>n</sub> = 0.9·F<sub>y</sub>·A','','toc'],
 ['Beam bending','F2.1','φM<sub>n</sub> = 0.9·F<sub>y</sub>·Z','For compact beams. A warning shows when the beam is not compact.','toc'],
 ['Beam shear','G2.1','0.6·F<sub>y</sub>·A<sub>w</sub>·C<sub>v1</sub>','','toc'],
 ['Tension with moment','H1.2','As H1 above','','toc'],
 ['Fillet welds','J2.4','φR<sub>n</sub> = 0.75 x 0.6·F<sub>EXX</sub> x 0.707·leg','E70 electrodes, 482 N/mm².','toc'],
 ['Spacing, edges and weld size','J3.3, J3.4, Table J2.4','s ≥ 2⅔·d, edge distance from the table','Shown as warnings.','toc']]},
{id:'simple',t:'Steel beam and anchor bolts',n:'Plain mechanics. These two menus give forces only and do not check a design code.',r:[
 ['Beam reactions','–','R<sub>right</sub> = w·L/2 + Σ P·x ÷ L<br>R<sub>left</sub> = w·L + Σ P − R<sub>right</sub>','Simple supports at both ends.','own'],
 ['Beam moment','–','M(x) = R<sub>left</sub>·x − w·x²/2 − Σ P·(x − x<sub>P</sub>)','The diagram and the highest value.','own'],
 ['Anchor bolt tension','–','F<sub>i</sub> = N ÷ n + M·y<sub>i</sub> ÷ Σy²','Rigid plate, moment about one axis.','own'],
 ['Anchor bolt shear','–','V ÷ n','Equal in every bolt.','own'],
 ['Anchor design','ACI 318 or EN 1992-4','–','Not in this program: bolt steel, concrete cone, pull-out and edge failure.','own']]}
];
const LINKS=[['OSHA 29 CFR 1910, Subpart D','https://www.ecfr.gov/current/title-29/subtitle-B/chapter-XVII/part-1910/subpart-D','free'],['AISC 360-16 with commentary','https://www.aisc.org/globalassets/aisc/publications/standards/a360-16-spec-and-commentary_june-2019_linked.pdf','free'],['AISI S100-16 (2020)','https://buildusingsteel-media.s3.amazonaws.com/wp-content/uploads/2023/06/23212326/AISI-S100-16-2020.pdf','free'],['EN 1004-1:2020 extract','https://cdn.standards.iteh.ai/samples/63236/2ed8b39b6d1b4a779b9a19f7463aa10f/SIST-EN-1004-1-2021.pdf','extract'],['ISO 14122-2:2016 extract','https://cdn.standards.iteh.ai/samples/61281/b6aa084df3c34d77b5037ae93968f5ef/ISO-14122-2-2016.pdf','extract'],['EN 1993-1-1:2005 extract','https://cdn.standards.iteh.ai/samples/12454/7d651195b4eb411f9407e7685284242c/SIST-EN-1993-1-1-2005.pdf','extract'],['EN 1993-1-8:2005 extract','https://cdn.standards.iteh.ai/samples/12455/2c2774017889491a84b4c3f5e7a02a2d/SIST-EN-1993-1-8-2005.pdf','extract'],['AS 1657:2018 at Standards Australia','https://store.standards.org.au/product/as-1657-2018','to buy']];
// Terminology: [heading, terms, shown in the report]. Each term: name in this program, symbol, unit, name in EN standards, name in American standards, meaning.
const TERMS=[
['Loads',[
 ['Dead load','G, D','kN/m²','permanent action','dead load','Load that is always there. Here it is the deck and the treads.'],
 ['Live load','Q, L','kN/m²','imposed load, variable action','live load','Load from people, tools and materials, spread over the platform.'],
 ['Wind load','q','kN/m²','wind action','wind load','Wind pressure on the tubes, the toe boards and a person.'],
 ['Concentrated load','Q<sub>k</sub>, P','kN','concentrated load','concentrated load','Load at one point, for the strength of the deck and the members. Also called a point load.'],
 ['Rated load','–','kg','rated load, maximum total load','rated load, maximum intended load','The greatest load of persons and tools the platform may carry. The recommended rated load is the most that passes every check.'],
 ['Horizontal force','H','kN','horizontal force','lateral load, side load','Sideways force from the user, used in the overturning check.'],
 ['Vertical edge load','P','kN','vertical load','vertical load','Downward load near the platform edge, used in the overturning check.'],
 ['Guardrail horizontal load','F','kN','horizontal concentrated load','outward force on the top rail','Outward load at one point of the guardrail. Also called the handrail load.'],
 ['Guardrail line load','q','kN/m','horizontal line load','uniform load on the top rail','Outward load along the whole guardrail.'],
 ['Guardrail vertical load','F','kN','vertical load','downward force on the top rail','Downward load on the guardrail.'],
 ['Self-weight','W','kN, kg','self-weight','dead load of the structure, self-weight','Weight of the frame, the deck and the ballast.'],
 ['Ballast','–','kg','ballast','counterweight, ballast','Weight added low down against overturning.'],
 ['Floor inclination','i','%','inclination','slope, out-of-level','Slope of the floor under the platform.'],
 ['Load factor','γ<sub>G</sub>, γ<sub>Q</sub>','–','partial factor for actions','load factor','Number that multiplies a load before the strength check.'],
 ['Load case','–','–','load case, combination of actions','load case, load combination','Loads that act together in one check.']],true],
['Overturning',[
 ['Overturning','–','–','overturning, loss of static equilibrium','overturning, tipping','The platform turns over the line through its outer wheels.'],
 ['Overturning axis','–','–','tilting axis, tipping line','overturning axis, fulcrum','The line through the outer wheels that the platform would turn about.'],
 ['Lever arm','a, b, z','m','lever arm','moment arm','Distance from a force to the overturning axis.'],
 ['Resisting moment','M<sub>st</sub>','kNm','stabilising moment','resisting moment, righting moment','Moment that holds the platform down: weight times lever arm.'],
 ['Overturning moment','M<sub>ot</sub>','kNm','overturning moment, destabilising moment','overturning moment','Moment that turns the platform over: forces times lever arm.'],
 ['Resultant moment','M<sub>R</sub>','kNm','resultant moment','net moment','Resisting moment less overturning moment.'],
 ['Factor of safety against overturning','FS','–','safety factor against overturning','factor of safety against overturning','Resisting moment divided by overturning moment.'],
 ['Limiting horizontal force','H<sub>max</sub>','kN','limiting horizontal force','lateral load at overturning','The horizontal force at which the platform starts to overturn.'],
 ['Height to base ratio','–','–','height to base ratio','height-to-base ratio','Platform height divided by the least base width.'],
 ['Centre of gravity','–','mm','centre of gravity','center of gravity','The point where the whole weight can be taken to act.'],
 ['Transverse, longitudinal','–','–','transverse, longitudinal','transverse, longitudinal','Across the width, and along the length of the platform.']],true],
['Wheels',[
 ['Wheel','–','–','castor, castor wheel','caster','Swivel wheel under the frame, with a brake.'],
 ['Wheel reaction','R','kN','wheel load, support reaction','wheel load, caster load','Force between one wheel and the floor.'],
 ['Wheel capacity','C','kg','load capacity','rated capacity','The load one wheel may carry, given by its supplier.'],
 ['Safety factor on wheel capacity','–','–','safety factor','safety factor','Extra allowance on the wheel reaction when a wheel is chosen.'],
 ['Track width','–','mm','track width','track width, base width','Distance between the wheels across the platform.'],
 ['Wheelbase','–','mm','wheelbase','wheelbase, base length','Distance between the wheels along the platform.'],
 ['Castor swivel offset','–','mm','castor offset','swivel lead','Distance from the swivel axis to the wheel axle. It can make the base smaller.'],
 ['Braking force','F','kN','braking force','braking force','Horizontal force that each braked wheel must hold.'],
 ['Coefficient of friction','μ','–','coefficient of friction','coefficient of friction','Friction needed between wheels and floor so that the platform does not slide.']],true],
['Platform and guardrail',[
 ['Platform, deck','–','–','platform, working platform','platform, work surface','The surface that people stand on.'],
 ['Guardrail','–','–','guard-rail, principal guardrail','guardrail, top rail','Rail and posts along the open edge of the platform.'],
 ['Midrail','–','–','knee-rail, intermediate guardrail','midrail','Rail between the guardrail and the platform.'],
 ['Toe board','–','–','toe board, toe-plate','toeboard','Low board that stops tools and feet at the edge.'],
 ['Stair angle','–','°','angle of pitch','stair angle, slope','Angle between the stair and the floor.'],
 ['Tread','–','–','tread, step','tread, step','The part of the stair that the foot stands on.'],
 ['Stringer','–','–','string, stringer','stringer','Sloping member that carries the treads.'],
 ['Bracing','–','–','bracing','bracing','Diagonal members that make the frame stiff.']],true],
['Member verification',[
 ['Yield strength','f<sub>y</sub>, F<sub>y</sub>','N/mm²','yield strength','yield stress','Stress at which the metal starts to stretch for good. 1 N/mm² is 1 MPa.'],
 ['Modulus of elasticity','E','N/mm²','modulus of elasticity','modulus of elasticity','Stiffness of the material.'],
 ['Axial force','N, P','kN','axial force','axial force','Tension or compression along the member.'],
 ['Shear force','V','kN','shear force','shear force','Force across the member.'],
 ['Bending moment','M','kNm','bending moment','flexural moment, bending moment','Moment that bends the member.'],
 ['Torsion','T','kNm','torsional moment','torsional moment','Moment that twists the member.'],
 ['Partial factor for material','γ<sub>M</sub>','–','partial factor for resistance, material','not used; resistance factor φ instead','Number that divides the strength in EN design.'],
 ['Resistance factor','φ','–','not used; partial factor γ<sub>M</sub> instead','resistance factor','Number that multiplies the nominal strength in American LRFD design.'],
 ['Design resistance','R<sub>d</sub>, φR<sub>n</sub>','kN, kNm','design resistance','design strength','Strength that may be used in design.'],
 ['Design action, required strength','E<sub>d</sub>, R<sub>u</sub>','kN, kNm','design effect of actions','required strength','Force or moment from the factored loads.'],
 ['Utilisation','–','%','utilisation','demand-to-capacity ratio','Design action divided by design resistance. It passes up to 100%.'],
 ['Equivalent stress','σ<sub>v</sub>','N/mm²','von Mises equivalent stress','von Mises stress','Normal and shear stress combined in one value.'],
 ['Buckling','–','–','flexural buckling','flexural buckling','A member in compression bends out sideways.'],
 ['Elastic critical force','N<sub>cr</sub>','kN','elastic critical force','elastic buckling load P<sub>e</sub>','Theoretical buckling force of a straight elastic member.'],
 ['Elastic buckling stress','F<sub>e</sub>','N/mm²','elastic critical stress','elastic buckling stress','Elastic critical force divided by the area.'],
 ['Non-dimensional slenderness','λ̄','–','non-dimensional slenderness','slenderness parameter λ<sub>c</sub>','How easily a member buckles.'],
 ['Reduction factor for buckling','χ','–','reduction factor','ratio F<sub>n</sub> ÷ F<sub>y</sub>','Part of the yield strength that is left because of buckling.'],
 ['Elastic critical load factor','α<sub>cr</sub>','–','elastic critical load factor','elastic buckling load factor','How many times the loads can grow before the frame buckles as a whole.'],
 ['Second-order effects','–','–','second-order effects','second-order effects, P-delta','Extra moments because the frame moves under load.'],
 ['Deflection','δ','mm','deflection','deflection','Movement of a member under load. For the deck beams the limit is span ÷ 200.']],true],
['Bolted connection',[
 ['End plate','t<sub>p</sub>','mm','end plate','end plate','Plate welded to the beam end and bolted to the support.'],
 ['Bolt row','–','–','bolt-row','bolt row','Bolts at the same height.'],
 ['Gauge','w','mm','gauge, spacing p<sub>2</sub>','gage','Distance between bolts across the web.'],
 ['Pitch','p','mm','pitch, spacing p<sub>1</sub>','pitch, spacing s','Distance between bolt rows.'],
 ['Edge distance','e','mm','edge distance, end distance','edge distance','From the bolt centre to the edge of the plate.'],
 ['Tensile strength','f<sub>u</sub>, F<sub>u</sub>','N/mm²','ultimate tensile strength','specified minimum tensile strength','Stress at which the steel breaks.'],
 ['Tensile stress area','A<sub>s</sub>, A<sub>b</sub>','mm²','tensile stress area A<sub>s</sub>','nominal bolt area A<sub>b</sub>','Bolt area used in the strength formulas. EN uses the area at the thread, AISC the nominal area.'],
 ['Bearing','F<sub>b,Rd</sub>','kN','bearing resistance','bearing and tearout strength','The bolt presses on the side of its hole.'],
 ['Punching','B<sub>p,Rd</sub>','kN','punching shear resistance','pull-through','The bolt head or nut pulls through the plate.'],
 ['Prying','Q','kN','prying force','prying action','Extra bolt tension because the plate bends.'],
 ['Fillet weld','a, w','mm','throat thickness a','leg size w','Triangular weld in a corner. The program asks for the leg.']],false],
['Beam and anchor bolts',[
 ['Reaction','R','kN','support reaction','support reaction','Force that a support gives back to the beam.'],
 ['Uniform load','w','kN/m','uniformly distributed load','uniformly distributed load','Load spread evenly along the beam.'],
 ['Span','L','m','span','span','Distance between the supports.'],
 ['Uplift','N','kN','tension, uplift','uplift, tension','Vertical force that pulls the plate away from the concrete.'],
 ['Anchor bolt','–','–','fastener, anchor bolt','anchor rod, anchor bolt','Bolt that holds a steel plate to concrete.']],false]
];
const plain=h=>h.replace(/<br>/g,' ').replace(/<[^>]+>/g,'').toLowerCase();
function html(q=''){
  const w=q.toLowerCase().split(/\s+/).filter(Boolean),hit=(g,r)=>{const t=plain(g.t+' '+r.slice(0,4).join(' '));return w.every(x=>t.includes(x))};
  const out=G.map(g=>{const r=g.r.filter(x=>hit(g,x));if(!r.length)return'';
    return`<details id="res-${g.id}"${w.length?' open':''}><summary>${g.t}</summary><p class="note">${g.n}</p><ul class="res">${r.map(([a,c,x,u,h])=>`<li><div><strong>${a}</strong><span class="cl">${c==='–'?'':c}</span></div><div>${x==='–'?'':`<p class="fx">${x}</p>`}${u?`<p>${u}</p>`:''}<p class="how ${HOW[h][1]}">${HOW[h][0]}</p></div></li>`).join('')}</ul></details>`}).join('');
  const t=TERMS.map(([h,r])=>[h,r.filter(x=>{const y=plain(h+' '+x.join(' ')+' terminology terms symbols');return w.every(k=>y.includes(k))})]).filter(x=>x[1].length);
  const words=t.length?`<details id="res-terms"${w.length?' open':''}><summary>Terminology: every term, symbol and unit</summary><p class="note">The program uses one name for each thing, in the menus, the 3D picture and the report. EN and American standards sometimes use another name for the same thing, and it is given here. The meanings are in our own words.</p>${t.map(([h,r])=>`<h3>${h}</h3><ul class="res">${r.map(([a,y,u,e,m,d])=>`<li><div><strong>${a}</strong><span class="cl">${[y!=='–'&&`Symbol ${y}`,u!=='–'&&`Unit ${u}`].filter(Boolean).join('<br>')}</span></div><div><p>${d}</p><p class="how">EN: ${e}<br>American: ${m}</p></div></li>`).join('')}</ul>`).join('')}</details>`:'';
  return words+out||'<p>Nothing matches these words. Try a shorter word, such as “wheel” or “6.3”.</p>';
}
return{G,HOW,LINKS,TERMS,html};
})();
if(typeof module!=='undefined')module.exports=RESOURCES;
