import { useEffect, useId, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';

interface ModalSheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  variant?: 'bottom' | 'center';
  children: ReactNode;
  hideHeader?: boolean;
}

export function ModalSheet({
  open,
  onClose,
  title,
  variant = 'bottom',
  children,
  hideHeader = false,
}: ModalSheetProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  // 同步原生关闭事件（Esc、返回手势、closedby="any"）
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      dialog.returnValue = '';
      onClose();
    };
    dialog.addEventListener('close', handleClose);

    // 针对尚未支持 closedby="any" 的浏览器提供指针坐标降级
    const supportsClosedBy = 'closedBy' in HTMLDialogElement.prototype;
    let pressedOutside = false;

    const isOutside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      );
    };

    const handlePointerDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e);
    };
    const handlePointerUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e)) {
        dialog.close();
      }
      pressedOutside = false;
    };

    if (!supportsClosedBy) {
      dialog.addEventListener('pointerdown', handlePointerDown);
      dialog.addEventListener('pointerup', handlePointerUp);
    }

    return () => {
      dialog.removeEventListener('close', handleClose);
      if (!supportsClosedBy) {
        dialog.removeEventListener('pointerdown', handlePointerDown);
        dialog.removeEventListener('pointerup', handlePointerUp);
      }
    };
  }, [onClose]);

  const positionClass =
    variant === 'bottom'
      ? 'm-0 mt-auto mx-auto w-full max-w-[430px] rounded-t-[28px] bg-white shadow-[0_-10px_40px_rgba(20,55,44,0.12)] animate-sheet-up'
      : 'm-auto w-[calc(100%-32px)] max-w-[380px] rounded-[24px] bg-white shadow-[0_18px_50px_rgba(20,55,44,0.16)] animate-pop-in';

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      className={`mint-dialog flex-col overflow-hidden ${positionClass}`}
      {...({ closedby: 'any' } as Record<string, string>)}
    >
      {hideHeader ? (
        <h1 id={titleId} className="sr-only">
          {title}
        </h1>
      ) : (
        <div className="flex items-center justify-between px-5 pt-4 pb-3 border-b border-[#F0F5F3]">
          <h1 id={titleId} className="text-[16px] font-semibold text-[#1F2D29]">
            {title}
          </h1>
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            aria-label="关闭弹窗"
            className="w-9 h-9 -mr-1 rounded-full flex items-center justify-center text-[#7A8D87] hover:bg-[#F2F7F5] active:scale-95 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      )}
      <div className="overflow-y-auto max-h-[82dvh]">{children}</div>
    </dialog>
  );
}
