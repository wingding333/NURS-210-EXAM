# Pharm Study Lab (shared, two-account)

Live page: https://claude.ai/artifact/FBFfxPAZrE19KQ1D7s2jAr (version 1796741562-e855)
Page capabilities: `db`, `sample`, `user` (scope `profile`).

## Layout
- `engine/`: question engine, mock exam engine, CSS and accessibility boot script, derived from the NURS 316 lab in the `nursing-study-lab` repository.
- `shared/`: page template, db sync, file parsing, question generation, tests.
- `dist/index.html`: the published build.

## Build and test
- `python3 shared/build.py`
- `python3 shared/test.py`: needs Playwright, Chrome at `/usr/bin/google-chrome`, and `npm i pdfjs-dist@3.11.174 jszip@3.10.1` in `/tmp/libs`.
  It uses stand-ins for `db`, `user` and `sample`. Live generation and second-account access are not covered.

No course content is stored here. Chapters, sources and questions live in the page's database.

## Architecture decisions
| Decision | Why | Alternative | Trade-off |
|---|---|---|---|
| One shared question bank in the page database | Both accounts see new content live | Separate copies with manual merging | Editor access also allows deleting content and changing the page |
| Generation inside the page | Either person can build without a chat session | Questions written in chat | Output needs review in the question bank |
| Second pass checks each batch against the source | Catches wrong answer keys | Single pass | More usage and time; errors can still pass |
| Reuse of the NURS 316 question and mock engine | Same rationale format and scoring | New engine | Mock exams only |
| Only extracted text is stored | Smaller storage | Store original files | Images and scanned pages are not read |
| Own repository, separate from `nursing-study-lab` | Keeps this course apart from the NURS 316 lab | `pharm-lab/` folder in that repository | Engine fixes must be copied between the two |
