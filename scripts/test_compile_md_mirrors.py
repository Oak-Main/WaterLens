"""Check Markdown link preservation and publication of public section mirrors."""

import json
from pathlib import Path
import tempfile
import unittest

from compile_md_mirrors import compile_mirrors, extract_article_markdown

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


class SectionMirrorTests(unittest.TestCase):
    def test_publishes_public_section_at_its_existing_path(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            dist = root / "dist"
            dist.mkdir()
            (dist / "methodology.html").write_text(HTML, encoding="utf-8")
            public = root / "web" / "public" / "aeo"
            public.mkdir(parents=True)
            section = "# Official records\n\nSee the EPA drinking water records.\n"
            (public / "public-water-records.md").write_text(section, encoding="utf-8")
            config = root / "aeo.config.json"
            config.write_text(json.dumps({
                "origin": "https://taptoglass.com",
                "pages": [{"path": "/methodology"}],
                "public_section_mirrors": ["public-water-records"],
            }), encoding="utf-8")

            summary = compile_mirrors(config, dist)
            entries = json.loads(Path(summary["kv_upload_path"]).read_text(encoding="utf-8"))
            bundle = {entry["key"]: entry["value"] for entry in entries}
            self.assertEqual(bundle["taptoglass.com/aeo/public-water-records.md"], section)
            self.assertEqual(bundle["taptoglass.com/aeo/methodology.md"], bundle["taptoglass.com/methodology.md"])
            self.assertEqual(
                bundle["taptoglass.com/llms.txt"].splitlines()[-1],
                "- [Official records](https://taptoglass.com/aeo/public-water-records.md)",
            )
            self.assertEqual(set(bundle), {
                "taptoglass.com/methodology.md",
                "taptoglass.com/aeo/methodology.md",
                "taptoglass.com/aeo/public-water-records.md",
                "taptoglass.com/llms.txt",
            })


if __name__ == "__main__":
    unittest.main()
