export function exportNotebook(pages: any[], flashcards: any[]) {
  let content = "# My Notebook\\n\\n";
  
  for (const page of pages) {
    content += `## ${page.title || 'Untitled Page'}\\n`;
    content += `*From PDF Page ${page.sourcePage}*\\n\\n`;
    // Basic strip of HTML
    const textContent = page.content.replace(/<[^>]+>/g, '');
    content += `${textContent}\\n\\n`;
  }

  if (flashcards && flashcards.length > 0) {
    content += "## Flashcards\\n\\n";
    content += "| Question | Answer |\\n";
    content += "| -------- | ------ |\\n";
    for (const card of flashcards) {
      content += `| ${card.question} | ${card.answer} |\\n`;
    }
  }

  const blob = new Blob([content], { type: 'text/markdown' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'Notebook.md';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
