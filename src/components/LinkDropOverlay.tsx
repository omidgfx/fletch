import {Link2, MousePointer2} from "lucide-react";

export function LinkDropOverlay() {
    return <div className="drop-overlay">
        <div className="drop-panel"><span><Link2/></span><h2>Drop links into Fletch</h2><p>Release anywhere to open the
            batch downloader with every detected HTTP or HTTPS link.</p>
            <div><MousePointer2/> Links will use Float Queue unless you choose another queue.</div>
        </div>
    </div>;
}
