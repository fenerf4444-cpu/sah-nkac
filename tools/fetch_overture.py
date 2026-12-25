"""Overture Maps (OpenStreetMap tabanlı) verisini İstanbul/Haliç penceresi için indirir.
Kullanım: pip install pyarrow shapely; python tools/fetch_overture.py 2026-12-16.0 VERI_KLASORU"""
import os, json, sys
import pyarrow.dataset as ds, pyarrow.fs as fs, pyarrow.compute as pc, shapely
rel, out = sys.argv[1], sys.argv[2]
opts = dict(anonymous=True, region='us-west-2')
if os.environ.get('HTTPS_PROXY'): opts['proxy_options'] = os.environ['HTTPS_PROXY']
if os.environ.get('SSL_CERT_FILE'): opts['tls_ca_file_path'] = os.environ['SSL_CERT_FILE']
s3 = fs.S3FileSystem(**opts)
x0, y0, x1, y1 = 28.952, 41.010, 28.990, 41.036
f = (pc.field('bbox','xmin') < x1) & (pc.field('bbox','xmax') > x0) & (pc.field('bbox','ymin') < y1) & (pc.field('bbox','ymax') > y0)
for theme, typ, cols in [('transportation','segment',['names','class','subtype','connectors','road_flags','access_restrictions','geometry']),
        ('buildings','building',['names','height','num_floors','class','geometry']), ('base','water',['names','class','subtype','geometry']),
        ('divisions','division',['names','subtype','geometry']), ('base','land_use',['names','class','geometry'])]:
    d = ds.dataset(f'overturemaps-us-west-2/release/{rel}/theme={theme}/type={typ}/', filesystem=s3, format='parquet')
    rows = d.to_table(filter=f, columns=[c for c in cols if c in d.schema.names]).to_pylist()
    for r in rows: r['geometry'] = shapely.from_wkb(r['geometry']).__geo_interface__
    json.dump(rows, open(os.path.join(out, typ + '.json'), 'w'), default=str)
    print(typ, len(rows), flush=True)
