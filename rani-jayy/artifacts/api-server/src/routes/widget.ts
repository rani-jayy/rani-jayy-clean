import { Router } from "express";

const router = Router();

router.get("/widget.js", (req, res) => {
  res.setHeader("Content-Type", "application/javascript");
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Cache-Control", "public, max-age=3600");

  const widgetScript = `
(function() {
  var RANI_API = "${process.env.REPLIT_DOMAINS ? 'https://' + process.env.REPLIT_DOMAINS.split(',')[0] : ''}/api";

  function createWidget(container) {
    container.innerHTML = \`
      <div id="rani-widget" style="font-family: system-ui, -apple-system, sans-serif; max-width: 420px; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 24px rgba(0,0,0,0.15); border: 1px solid #e5e7eb;">
        <div style="background: #15803d; color: white; padding: 16px 20px; display: flex; align-items: center; gap: 10px;">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="1" y="3" width="15" height="13"/><polygon points="16 8 20 8 23 11 23 16 16 16 16 8"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/></svg>
          <span style="font-weight: 700; font-size: 15px;">RANI JAYY! — تتبع طلبك</span>
        </div>
        <div style="padding: 20px; background: white;">
          <div style="display: flex; gap: 8px; margin-bottom: 16px;">
            <input id="rani-order-input" type="text" placeholder="أدخل رقم الطلب" 
              style="flex: 1; padding: 10px 14px; border: 1.5px solid #d1d5db; border-radius: 8px; font-size: 14px; outline: none; direction: rtl; text-align: right;"
            />
            <button id="rani-track-btn" 
              style="background: #15803d; color: white; border: none; padding: 10px 18px; border-radius: 8px; font-weight: 600; cursor: pointer; font-size: 14px; white-space: nowrap;">
              تتبع
            </button>
          </div>
          <div id="rani-result" style="display: none;"></div>
          <div id="rani-map" style="height: 220px; border-radius: 8px; overflow: hidden; margin-top: 12px; display: none;"></div>
        </div>
      </div>
    \`;

    var input = container.querySelector('#rani-order-input');
    var btn = container.querySelector('#rani-track-btn');
    var result = container.querySelector('#rani-result');
    var mapEl = container.querySelector('#rani-map');
    var leafletMap = null;
    var marker = null;
    var trackInterval = null;

    function getStatusText(status) {
      var map = { pending: 'في الانتظار', assigned: 'تم تعيين سائق', in_transit: 'في الطريق', delivered: 'تم التوصيل', cancelled: 'ملغى' };
      return map[status] || status;
    }
    function getStatusColor(status) {
      var map = { pending: '#6b7280', assigned: '#3b82f6', in_transit: '#f97316', delivered: '#16a34a', cancelled: '#ef4444' };
      return map[status] || '#6b7280';
    }

    function initMap(lat, lng) {
      if (!window.L) return;
      mapEl.style.display = 'block';
      if (!leafletMap) {
        leafletMap = L.map(mapEl).setView([lat, lng], 14);
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '&copy; OpenStreetMap' }).addTo(leafletMap);
        var icon = L.divIcon({ html: '<div style="background:#f97316;width:16px;height:16px;border-radius:50%;border:3px solid white;box-shadow:0 2px 6px rgba(0,0,0,0.4)"></div>', className: '', iconSize: [16, 16], iconAnchor: [8, 8] });
        marker = L.marker([lat, lng], { icon: icon }).addTo(leafletMap);
      } else {
        leafletMap.setView([lat, lng], 14);
        marker.setLatLng([lat, lng]);
      }
    }

    function loadLeaflet(cb) {
      if (window.L) { cb(); return; }
      var css = document.createElement('link'); css.rel = 'stylesheet'; css.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css'; document.head.appendChild(css);
      var js = document.createElement('script'); js.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js'; js.onload = cb; document.head.appendChild(js);
    }

    function track() {
      var orderId = input.value.trim().toUpperCase();
      if (!orderId) return;
      result.style.display = 'block';
      result.innerHTML = '<p style="color:#6b7280;text-align:center;font-size:14px;">جاري التتبع...</p>';

      fetch(RANI_API + '/track/' + orderId)
        .then(function(r) { return r.json(); })
        .then(function(data) {
          if (data.error) {
            result.innerHTML = '<p style="color:#ef4444;text-align:center;font-size:14px;">رقم الطلب غير موجود</p>';
            return;
          }
          var statusColor = getStatusColor(data.status);
          result.innerHTML = \`
            <div style="direction:rtl;text-align:right;">
              <div style="display:flex;align-items:center;gap:8px;margin-bottom:10px;">
                <span style="background:\${statusColor};color:white;padding:4px 12px;border-radius:20px;font-size:13px;font-weight:600;">\${getStatusText(data.status)}</span>
                <span style="color:#6b7280;font-size:13px;">\${data.orderId}</span>
              </div>
              <p style="margin:6px 0;font-size:14px;color:#111;"><strong>العميل:</strong> \${data.customerName}</p>
              <p style="margin:6px 0;font-size:13px;color:#6b7280;">\${data.deliveryAddress}</p>
              \${data.driverName ? '<p style="margin:6px 0;font-size:13px;color:#374151;"><strong>السائق:</strong> ' + data.driverName + '</p>' : ''}
              \${data.eta ? '<p style="margin:6px 0;font-size:13px;color:#f97316;"><strong>الوقت المتوقع:</strong> ' + data.eta + '</p>' : ''}
            </div>
          \`;
          if (data.lat && data.lng) {
            loadLeaflet(function() { initMap(data.lat, data.lng); });
          }
        })
        .catch(function() {
          result.innerHTML = '<p style="color:#ef4444;text-align:center;font-size:14px;">خطأ في الاتصال</p>';
        });
    }

    btn.addEventListener('click', function() {
      if (trackInterval) clearInterval(trackInterval);
      track();
      trackInterval = setInterval(track, 5000);
    });
    input.addEventListener('keydown', function(e) { if (e.key === 'Enter') btn.click(); });
  }

  document.querySelectorAll('#rani-tracker').forEach(createWidget);
})();
  `.trim();

  res.send(widgetScript);
});

export default router;
