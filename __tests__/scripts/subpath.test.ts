const {
  applyHtmlBaseUrl,
  findSubpathViolations,
  findUnprefixedAbsoluteUrls,
  normalizeBaseUrl,
} = require('../../scripts/lib/subpath.js');

describe('normalizeBaseUrl', () => {
  it.each([
    ['/goat', '/goat'],
    ['/goat/', '/goat'],
    ['goat', '/goat'],
    [' /goat// ', '/goat'],
    ['/a/b/', '/a/b'],
  ])('normalises %j to %j', (input, expected) => {
    expect(normalizeBaseUrl(input)).toBe(expected);
  });

  it.each([[undefined], [''], ['/'], ['  ']])('treats %j as the domain root', (input) => {
    expect(normalizeBaseUrl(input)).toBe('');
  });
});

describe('findUnprefixedAbsoluteUrls', () => {
  it('reports nothing for a fully prefixed build', () => {
    const html = '<script src="/goat/_expo/static/js/web/entry-1.js" defer></script>';
    const js = 'x={uri:"/goat/assets/assets/exercises/Ab_Roller/0.jpg"};import("/goat/_expo/a.js")';
    expect(findUnprefixedAbsoluteUrls(html, '/goat')).toEqual([]);
    expect(findUnprefixedAbsoluteUrls(js, '/goat')).toEqual([]);
  });

  it('reports root-absolute chunk and asset strings in JS', () => {
    const js = 'import("/_expo/static/js/web/history-1.js");y={uri:\'/assets/assets/a.jpg\'}';
    expect(findUnprefixedAbsoluteUrls(js, '/goat')).toEqual([
      '/_expo/static/js/web/history-1.js',
      '/assets/assets/a.jpg',
    ]);
  });

  it('reports root-absolute src/href attributes outside the base', () => {
    const html = '<link href="/favicon.ico"><script src="/_expo/x.js"></script><a href="/goat/">';
    expect(findUnprefixedAbsoluteUrls(html, '/goat')).toEqual(['/_expo/x.js', '/favicon.ico']);
  });

  it('does not mistake a sibling prefix for the base', () => {
    expect(findUnprefixedAbsoluteUrls('<a href="/goatee/x">', '/goat')).toEqual(['/goatee/x']);
  });

  it('ignores the server-only expo-router loader endpoint', () => {
    const js = ['return`/_expo/loaders', '{s}', '{c}`'].join('$');
    expect(findUnprefixedAbsoluteUrls(js, '/goat')).toEqual([]);
  });

  it('accepts relative and protocol-relative URLs', () => {
    const html = '<script src="./sw.js"></script><img src="//cdn.example.com/a.png">';
    expect(findUnprefixedAbsoluteUrls(html, '/goat')).toEqual([]);
  });

  it('reports nothing for the domain root, where absolute URLs are correct', () => {
    expect(findUnprefixedAbsoluteUrls('<script src="/_expo/x.js"></script>', '')).toEqual([]);
    expect(findUnprefixedAbsoluteUrls('<script src="/_expo/x.js"></script>', '/')).toEqual([]);
  });
});

describe('findSubpathViolations', () => {
  it('names the file and URL of every violation', () => {
    const files = [
      { path: 'index.html', content: '<script src="/goat/_expo/ok.js"></script>' },
      { path: '_expo/static/js/web/entry.js', content: 'import("/_expo/static/js/web/late.js")' },
    ];
    expect(findSubpathViolations(files, '/goat')).toEqual([
      { file: '_expo/static/js/web/entry.js', url: '/_expo/static/js/web/late.js' },
    ]);
  });

  it('returns an empty list when every file is clean', () => {
    expect(findSubpathViolations([{ path: 'a.js', content: 'x' }], '/goat')).toEqual([]);
  });
});

describe('applyHtmlBaseUrl', () => {
  it('prefixes root-absolute src and href attributes', () => {
    const html = '<link href="/manifest.webmanifest"><script src="/_expo/x.js"></script>';
    expect(applyHtmlBaseUrl(html, '/goat')).toBe(
      '<link href="/goat/manifest.webmanifest"><script src="/goat/_expo/x.js"></script>',
    );
  });

  it('does not double-prefix URLs already under the base', () => {
    const html = '<link href="/goat/manifest.webmanifest">';
    expect(applyHtmlBaseUrl(html, '/goat')).toBe(html);
  });

  it('leaves relative and protocol-relative URLs alone', () => {
    const html = '<script src="./sw.js"></script><img src="//cdn.example.com/a.png">';
    expect(applyHtmlBaseUrl(html, '/goat')).toBe(html);
  });

  it('changes nothing at the domain root', () => {
    const html = '<link href="/manifest.webmanifest">';
    expect(applyHtmlBaseUrl(html, '')).toBe(html);
  });
});
