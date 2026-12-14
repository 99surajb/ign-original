import { cn } from '@/lib/cn';

interface TagProps extends React.HTMLAttributes<HTMLSpanElement> {
  children: React.ReactNode;
  onRemove?: () => void;
  removable?: boolean;
}

export function Tag({ className, children, onRemove, removable = false, ...props }: TagProps) {
  return (
    <span className={cn('tag', className)} {...props}>
      {children}
      {removable && onRemove && (
        <button
          type="button"
          className="tag-remove"
          aria-label="Remove tag"
          onClick={onRemove}
        >
          ×
        </button>
      )}
    </span>
  );
}

Tag.displayName = 'Tag';
