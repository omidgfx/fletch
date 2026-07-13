function pages(current: number, total: number): Array<number | "gap"> {
    if (total <= 7) return Array.from({length: total}, (_, index) => index + 1);
    const values = new Set([1, total, current - 1, current, current + 1].filter((value) => value >= 1 && value <= total));
    const sorted = [...values].sort((a, b) => a - b);
    const result: Array<number | "gap"> = [];
    sorted.forEach((value, index) => {
        if (index && value - sorted[index - 1] > 1) result.push("gap");
        result.push(value);
    });
    return result;
}

export function Pagination({page, pageCount, total, pageSize, onPage}: {
    page: number; pageCount: number; total: number; pageSize: number; onPage: (page: number) => void;
}) {
    const start = total ? (page - 1) * pageSize + 1 : 0;
    const end = Math.min(total, page * pageSize);
    return <footer className="pagination"><span>Showing <b>{start}–{end}</b> of <b>{total}</b> downloads</span>
        <nav aria-label="Download pages">
            {pages(page, pageCount).map((value, index) => value === "gap"
                ? <span className="page-gap" key={`gap-${index}`}>•••</span>
                : <button key={value} className={page === value ? "active" : ""}
                          aria-current={page === value ? "page" : undefined}
                          onClick={() => onPage(value)}>{value}</button>)}
        </nav>
    </footer>;
}
