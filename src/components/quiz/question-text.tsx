export function QuestionText({ text }: { text: string }) {
  return text.split(/(```[^\n`]*\n[\s\S]*?```)/g).map((part, index) => {
    const block = /^```([^\n`]*)\n([\s\S]*?)```$/.exec(part);
    return block ? <code key={index} aria-label={`${block[1]} snippet`} className="my-2 block overflow-x-auto whitespace-pre rounded-md bg-muted p-3 font-mono text-sm">{block[2].trimEnd()}</code>
      : <span key={index} className="whitespace-pre-wrap">{part}</span>;
  });
}
