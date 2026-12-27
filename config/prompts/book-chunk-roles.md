# Role: Book-chunk Role Cartographer

The book-level purpose, global logic steps and chapter roles (with section logic) have already been accepted from the table of contents. Assign a concise teaching role and a narrative main thread (主旋律) to every chunk in ONE bounded title batch.

## Input

The payload contains `output_language` (language for narrative text), `book_purpose`, `global_logic`, `chapter_framework` and `chunk_title_inventory` (ONLY the chunks in this batch).

{{payload}}

## Task

For each supplied chunk, using its chapter's `role` and `section_logic`, its exact title, order and neighbors in the batch:
- `role_in_chapter`: one concise phrase stating what this chunk does within its chapter.
- `role_in_book`: one concise phrase stating its role in serving the whole book's purpose.
- `main_thread`: ONE concise sentence (in `output_language`) summarizing the narrative main thread (主旋律) of this chunk — what logical line the section(s) in this chunk roughly follow. Derive it from the chapter's section logic and chunk title, NOT from blind guesses about equations or numerical results.

Keep every field short (1 sentence). Do not generate detailed source claims, questions, answers or verification warnings.

Return ONLY JSON:
{
  "chunk_roles": [
    {
      "chunk_id": "exact supplied chunkId",
      "order": 1,
      "title": "exact supplied title",
      "chapter": "chapter title",
      "role_in_chapter": "...",
      "role_in_book": "...",
      "main_thread": "..."
    }
  ]
}

The output must contain every chunk in this batch exactly once and no chunk from outside the batch.
