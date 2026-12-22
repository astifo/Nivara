"""Convert GCC PDFs locally. Only the whitelisted public planning fields leave this script."""
import json
import re
import sys
from pathlib import Path
import pymupdf

def extract(file, pages, width):
    with pymupdf.open(file) as doc:
        for page in pages:
            table = doc[page-1].find_tables()[0]
            assert table.col_count == width
            for raw in table.extract()[1:]:
                yield page, [' '.join((value or '').split()) for value in raw]

sites, flood = [], []
for page, (i, zone, ward, name, capacity, *_) in extract(sys.argv[1], range(1,19), 9):
    assert int(i)==len(sites)+1 and name and not re.search(r'\d{9}',name), i
    sites.append(dict(id=int(i), page=page, zone=int(zone), ward=ward, name=name, capacity=int(capacity)))
for page, (i, zone, ward, name, *columns) in extract(sys.argv[2], range(120,124), 8):
    assert int(i)==len(flood)+1 and name and sum(map(bool,columns))==1, (i,columns)
    depth=['Above 5 ft','3–5 ft','2–3 ft','Below 2 ft'][next(j for j,v in enumerate(columns) if v)]
    flood.append(dict(id=int(i),page=page,zone=int(zone),ward=ward,name=name,depth=depth))
assert len(sites)==215 and len(flood)==75
for row in sites+flood:
    assert 1<=row['zone']<=15 and row['ward'] and row.get('capacity',1)>0, row['id']
Path(__file__).with_name('gcc.json').write_text(json.dumps(dict(sites=sites,flood=flood),ensure_ascii=False,indent=2)+'\n',encoding='utf8')
