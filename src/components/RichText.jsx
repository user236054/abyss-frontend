import ReactMarkdown from 'react-markdown';
import { useState } from 'react';


const syntaxPattern = /\{(braise|sauge|ocre|nuit)\}([\s\S]*?)\{\/\1\}|\|\|([\s\S]*?)\|\|/g;

function remarkAbyssSyntax() {
  return (tree) => {
    function transform(parent) {
      if (!parent.children) return;
      parent.children = parent.children.flatMap((node) => {
        if (node.type !== 'text') {
          transform(node);
          return [node];
        }

        const parts = [];
        let lastIndex = 0;
        syntaxPattern.lastIndex = 0;
        for (const match of node.value.matchAll(syntaxPattern)) {
          const index = match.index ?? 0;
          if (index > lastIndex) {
            parts.push({ type: 'text', value: node.value.slice(lastIndex, index) });
          }
          if (match[1]) {
            parts.push({
              type: 'color',
              data: {
                hName: 'span',
                hProperties: { className: [`md-color-${match[1]}`] },
              },
              children: [{ type: 'text', value: match[2] }],
            });
          } else {
            parts.push({
              type: 'redaction',
              data: {
                hName: 'span',
                hProperties: { className: ['redacted-syntax'] },
              },
              children: [{ type: 'text', value: match[3] }],
            });
          }
          lastIndex = index + match[0].length;
        }

        if (lastIndex === 0) return [node];
        if (lastIndex < node.value.length) {
          parts.push({ type: 'text', value: node.value.slice(lastIndex) });
        }
        return parts;
      });
    }

    transform(tree);
  };
}

function RedactedSpan({ children }) {
  const [revealed, setRevealed] = useState(false);

  return (
    <span className={`redacted-text ${revealed ? 'revealed' : ''}`}>
      <button
        className="redacted-trigger"
        type="button"
        aria-expanded={revealed}
        onClick={() => setRevealed((value) => !value)}
      >
        {revealed ? 'refermer le passage' : 'passage caviardé'}
      </button>
      {revealed && <span className="redacted-value">{children}</span>}
    </span>
  );
}

function safeUrlTransform(value) {
  if (!/^https?:\/\//i.test(value)) return '';
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:' ? url.href : '';
  } catch {
    return '';
  }
}

export default function RichText({ children, className = '' }) {
  const text = Array.isArray(children) ? children.join('\n') : String(children ?? '');

  return (
    <div className={`rich-text md ${className}`.trim()}>
      <ReactMarkdown
        skipHtml
        remarkPlugins={[remarkAbyssSyntax]}
        urlTransform={safeUrlTransform}
        components={{
          a: ({ node: _node, href, children: linkText }) => {
            const safeHref = safeUrlTransform(href ?? '');
            return safeHref
              ? <a href={safeHref} target="_blank" rel="noopener noreferrer nofollow">{linkText}</a>
              : <>{linkText}</>;
          },
          img: () => null,
          span: ({ node: _node, className, children: spanContent }) => (
            className?.split(' ').includes('redacted-syntax')
              ? <RedactedSpan>{spanContent}</RedactedSpan>
              : <span className={className}>{spanContent}</span>
          ),
        }}
      >
  
        {text}
      </ReactMarkdown>
    </div>
  );
}
