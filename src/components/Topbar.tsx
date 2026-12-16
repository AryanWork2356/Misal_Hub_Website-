import { HoursText, OpenLive } from './OpenLive';

export default function Topbar() {
  return (
    <div className="topbar">
      <div className="topbar-inner">
        <span>Shop 2/3, Silver Cassia Apt, Mira Road East</span>
        <span>Open: <HoursText /> Daily &nbsp;|&nbsp; <OpenLive /></span>
        <span>+91 90041 67448</span>
      </div>
    </div>
  );
}
