// Turns a bare postcode, such as NE100EY, into a town people know. The coordinates are in data/places.json.
// Only well-known towns are listed, because the nearest place on the full list is often a hamlet.
import { milesBetween } from './geo.mjs';

const TOWNS = "aberdeen|aberystwyth|abingdon-on-thames|accrington|aldershot|altrincham|amersham|ashford|aylesbury|ayr|banbury|bangor|barking|barnsley|barnstaple|barrow-in-furness|basildon|basingstoke|bath|bedford|belfast|bicester|birkenhead|birmingham|blackburn|blackpool|bolton|bournemouth|bracknell|bradford|braintree|brentwood|bridgwater|brighton|bristol|bromley|burgess hill|burnley|burton upon trent|bury|camberley|cambridge|cannock|canterbury|cardiff|carlisle|chatham|chelmsford|cheltenham|chester|chesterfield|chichester|chippenham|chorley|colchester|corby|coventry|crawley|crewe|croydon|darlington|dartford|daventry|derby|dewsbury|didcot|doncaster|dover|droitwich|dudley|dumfries|dundee|dunfermline|durham|eastbourne|eastleigh|edinburgh|ellesmere port|epsom|exeter|falkirk|fareham|farnborough|fleet|folkestone|gateshead|gillingham|glasgow|gloucester|grantham|gravesend|great yarmouth|grimsby|guildford|halifax|harlow|harrogate|harrow|hartlepool|hastings|hemel hempstead|hereford|hertford|heywood|high wycombe|hinckley|horsham|huddersfield|huntingdon|ipswich|keighley|kendal|kettering|kidderminster|kilmarnock|king's lynn|kingston upon hull|kirkcaldy|lancaster|leeds|leicester|leighton buzzard|leyland|lichfield|lincoln|liverpool|livingston|londonderry|loughborough|lowestoft|luton|macclesfield|maidenhead|maidstone|manchester|mansfield|middlesbrough|milton keynes|morecambe|newark-on-trent|newbury|newcastle upon tyne|newport|newquay|newton abbot|normanton|northampton|northwich|norwich|nottingham|nuneaton|oldham|oxford|paignton|perth|peterborough|plymouth|poole|portsmouth|preston|ramsgate|reading|redditch|redhill|rochdale|rotherham|rugby|runcorn|salford|salisbury|sandwich|scarborough|scunthorpe|sheffield|shoreham-by-sea|shrewsbury|sittingbourne|skipton|slough|solihull|south shields|southampton|southend-on-sea|southport|st. albans|st. helens|stafford|stevenage|stirling|stockport|stockton-on-tees|stoke-on-trent|stourbridge|stratford-upon-avon|sunderland|sutton|swindon|tamworth|taunton|telford|torquay|truro|tunbridge wells|wakefield|walsall|wareham|warrington|warwick|watford|wellingborough|wells|welwyn garden city|west bromwich|weston-super-mare|weymouth|whitehaven|widnes|wigan|winchester|winsford|wisbech|woking|wokingham|wolverhampton|worcester|workington|worksop|worthing|yeovil|york".split('|');
// Towns the place file spells another way.
const ALSO = { swansea: [51.62, -3.94], wrexham: [53.05, -2.99], inverness: [57.48, -4.22], bridgend: [51.51, -3.58], cwmbran: [51.65, -3.02], deeside: [53.2, -3.04], 'merthyr tydfil': [51.75, -3.38], 'leamington spa': [52.29, -1.54], uxbridge: [51.55, -0.48], lisburn: [54.51, -6.04] };
const POSTCODE = /^([a-z]{1,2}\d[a-z\d]?)(\s?\d[a-z]{2})?$/i;
const LONDON = /^(E|EC|N|NW|SE|SW|W|WC)\d/;
const titled = (s) => s.replace(/(^|[\s-])([a-z])/g, (m, a, b) => a + b.toUpperCase()).replace(/([ -])(Upon|On|By|In|Super|Under)(?=[ -])/g, (m, a, b) => a + b.toLowerCase());

// Returns "Gateshead", "Near Liverpool", or null when the place is not a bare postcode or cannot be found.
export function townFor(location, places) {
  const district = POSTCODE.exec(String(location || '').trim())?.[1].toUpperCase();
  if (!district) return null;
  if (LONDON.test(district)) return 'London';
  const at = places?.d[district];
  if (!at) return null;
  let best = null, far = 20;
  for (const name of [...TOWNS, ...Object.keys(ALSO)]) { const spot = ALSO[name] || places.t[name], d = spot ? milesBetween(at, spot) : Infinity; if (d < far) { far = d; best = name; } }
  return best && (far <= 4 ? titled(best) : `Near ${titled(best)}`);
}
export const withTown = (job, places) => { const town = townFor(job.location, places); return town ? { ...job, town } : job; };
