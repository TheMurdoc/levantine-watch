"""The source rule applies to the host, not a suffix of an unrelated domain."""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[2] / 'tools/landmarks'))
import places

sample = dict(name='Test', text='word ' * 40, c=[33.36, 35.17], view=[17, 60, 0])
for host, wiki in [('wikipedia.org', True), ('el.wikipedia.org.', True), ('tr.wikipedia.org', True),
                   ('notwikipedia.org', False), ('example.org', False)]:
    assert places.wikipedia('https://' + host + '/wiki/test') == wiki, host
for url in ['https://', 'https:///test', 'https://[']:
    assert 'source' in places.fields(dict(sample, source=url)), url
print('landmark source hosts: ok')
