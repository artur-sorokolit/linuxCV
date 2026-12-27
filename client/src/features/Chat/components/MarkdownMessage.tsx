import { memo } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

interface MarkdownMessageProps {
  content: string;
}

const MarkdownMessage = memo(({ content }: MarkdownMessageProps) => (
  <ReactMarkdown remarkPlugins={[remarkGfm]} disallowedElements={['img']}>
    {content}
  </ReactMarkdown>
));

export default MarkdownMessage;
