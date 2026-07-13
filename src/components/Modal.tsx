import {type ReactNode, useEffect, useRef} from "react";
import {X} from "lucide-react";

const modalStack: symbol[] = [];

export function Modal({title, subtitle, children, onClose, wide = false}: {
    title: string; subtitle?: string; children: ReactNode; onClose: () => void; wide?: boolean;
}) {
    const id = useRef(Symbol(title));
    useEffect(() => {
        const modalId = id.current;
        modalStack.push(modalId);
        const close = (event: KeyboardEvent) => {
            if (event.key === "Escape" && modalStack.at(-1) === modalId) {
                event.preventDefault();
                onClose();
            }
        };
        window.addEventListener("keydown", close);
        return () => {
            window.removeEventListener("keydown", close);
            const index = modalStack.lastIndexOf(modalId);
            if (index >= 0) modalStack.splice(index, 1);
        };
    }, [onClose]);
    return <div className="modal-backdrop" role="presentation"
                onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
        <section className={`modal ${wide ? "modal-wide" : ""}`} role="dialog" aria-modal="true" aria-label={title}
                 onMouseDown={(event) => event.stopPropagation()}>
            <header className="modal-head">
                <div><h2>{title}</h2>{subtitle && <p>{subtitle}</p>}</div>
                <button className="icon-button" onClick={onClose} aria-label="Close"><X/></button>
            </header>
            {children}
        </section>
    </div>;
}
