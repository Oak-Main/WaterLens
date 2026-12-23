"""Links on a page must keep their text and address in its Markdown mirror."""

import unittest

from compile_md_mirrors import extract_article_markdown

HTML = """<main><nav><a href="/">Home</a></nav><h1>Title</h1>
<p>See the <a href="/registry">guide [v2]</a>. Then <a href="#top">go up</a>.</p>
<ul><li><a href="/pws/state/ohio"><span>Ohio</span><span>5</span></a></li>
<li>Rule: <a href="https://www.epa.gov/a_(b)">EPA</a>, 2026</li></ul>
<div><a href="/contaminants">Glossary <span aria-hidden="true">\u2192</span></a></div>
<a href="/cards"><h3>Card</h3><p>Details</p></a>
<table><tr><th><a href="/t">Cell</a></th></tr></table>
<p><a href="mailto:a@example.com">Email</a></p></main>"""


class LinkTests(unittest.TestCase):
    def test_links(self):
        markdown, _ = extract_article_markdown(HTML, "https://example.com/page", "/page", "Title")
        body = markdown.split("---\n", 2)[2]
        for expected in [
            "See the [guide \\[v2\\]](https://example.com/registry). Then go up .",
            "- [Ohio 5](https://example.com/pws/state/ohio)\n",
            "- Rule: [EPA](https://www.epa.gov/a_%28b%29), 2026\n",
            "\n[Glossary](https://example.com/contaminants)\n",
            "### [Card](https://example.com/cards)\n\nDetails\n",
            "| [Cell](https://example.com/t) |",
            "\nEmail\n",
        ]:
            self.assertIn(expected, body)
        self.assertNotIn("Home", body)


if __name__ == "__main__":
    unittest.main()
