import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { Complaint, UrgencyLevel } from '../types';
import { MapPin, Navigation, Filter, AlertTriangle, Layers, Maximize2 } from 'lucide-react';
import { getCategoryIcon, getStatusBadge, getUrgencyBadge } from './ComplaintCard';

interface CivicMapProps {
  complaints: Complaint[];
  onSelectComplaint: (complaint: Complaint) => void;
}

export const CivicMap: React.FC<CivicMapProps> = ({ complaints, onSelectComplaint }) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);

  const [filterUrgency, setFilterUrgency] = useState<string>('All');
  const [filterStatus, setFilterStatus] = useState<string>('All');

  // Filter complaints that actually have coordinates (never fabricate!)
  const geolocatedComplaints = complaints.filter(
    (c) => typeof c.latitude === 'number' && typeof c.longitude === 'number' && !isNaN(c.latitude) && !isNaN(c.longitude)
  );

  const displayedComplaints = geolocatedComplaints.filter((c) => {
    if (filterUrgency !== 'All' && c.urgency !== filterUrgency) return false;
    if (filterStatus !== 'All' && c.status !== filterStatus) return false;
    return true;
  });

  // Initialize Leaflet map
  useEffect(() => {
    if (!mapContainerRef.current) return;

    if (!mapInstanceRef.current) {
      // Center default on Thanjavur / Tamil Nadu coordinates (10.7870, 79.1378)
      const map = L.map(mapContainerRef.current).setView([10.7870, 79.1378], 13);

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors | CivicVoice',
        maxZoom: 19,
      }).addTo(map);

      markersLayerRef.current = L.layerGroup().addTo(map);
      mapInstanceRef.current = map;
    }

    return () => {
      // Map cleanup if container unmounts
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  // Update markers when displayed complaints change
  useEffect(() => {
    if (!mapInstanceRef.current || !markersLayerRef.current) return;

    markersLayerRef.current.clearLayers();

    const bounds: [number, number][] = [];

    displayedComplaints.forEach((c) => {
      const lat = c.latitude!;
      const lng = c.longitude!;
      bounds.push([lat, lng]);

      // Category / Urgency color
      let markerColor = '#10b981'; // emerald
      if (c.urgency === 'Critical') markerColor = '#e11d48'; // rose
      else if (c.urgency === 'High') markerColor = '#d97706'; // amber
      else if (c.category.includes('Water')) markerColor = '#0284c7'; // blue
      else if (c.category.includes('Drainage')) markerColor = '#06b6d4'; // cyan

      const customIcon = L.divIcon({
        className: 'custom-civic-marker',
        html: `
          <div style="
            background-color: ${markerColor};
            width: 32px;
            height: 32px;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            color: white;
            box-shadow: 0 4px 12px rgba(0,0,0,0.3);
            border: 2px solid white;
            font-weight: bold;
            font-size: 11px;
            cursor: pointer;
          ">
            📍
          </div>
        `,
        iconSize: [32, 32],
        iconAnchor: [16, 32],
        popupAnchor: [0, -32],
      });

      const marker = L.marker([lat, lng], { icon: customIcon });

      const popupHtml = `
        <div style="font-family: inherit; font-size: 12px; max-width: 240px; padding: 4px;">
          <div style="font-size: 10px; font-weight: bold; color: #64748b; margin-bottom: 2px;">
            ${c.id} • ${c.urgency} Priority
          </div>
          <div style="font-size: 13px; font-weight: bold; color: #0f172a; margin-bottom: 4px;">
            ${c.title}
          </div>
          <div style="color: #475569; margin-bottom: 6px;">
            ${c.locationName}
          </div>
          <div style="margin-bottom: 8px;">
            <span style="background-color: #f1f5f9; padding: 2px 6px; border-radius: 4px; font-size: 10px; font-weight: 600; color: #334155;">
              Status: ${c.status}
            </span>
          </div>
          <button id="btn-${c.id}" style="
            width: 100%;
            background-color: #059669;
            color: white;
            border: none;
            padding: 6px 10px;
            border-radius: 8px;
            font-weight: bold;
            font-size: 11px;
            cursor: pointer;
          ">
            View Grievance Lifecycle
          </button>
        </div>
      `;

      marker.bindPopup(popupHtml);

      marker.on('popupopen', () => {
        const btn = document.getElementById(`btn-${c.id}`);
        if (btn) {
          btn.onclick = () => {
            onSelectComplaint(c);
          };
        }
      });

      markersLayerRef.current?.addLayer(marker);
    });

    // Fit map bounds to show all markers if any
    if (bounds.length > 0) {
      mapInstanceRef.current.fitBounds(bounds, { padding: [40, 40], maxZoom: 15 });
    }
  }, [displayedComplaints, onSelectComplaint]);

  return (
    <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm flex flex-col h-[78vh]">
      {/* Map Control Toolbar */}
      <div className="p-4 bg-slate-900 text-white flex flex-wrap items-center justify-between gap-3 border-b border-slate-800">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
            <MapPin className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              Interactive Civic Grievance Map
            </h2>
            <p className="text-[11px] text-slate-400">
              Visualizing {displayedComplaints.length} verified geolocated complaints in Tamil Nadu
            </p>
          </div>
        </div>

        {/* Filter Chips */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <div className="flex items-center gap-1.5 bg-slate-800 px-2.5 py-1.5 rounded-xl border border-slate-700">
            <span className="text-slate-400 text-[11px]">Priority:</span>
            <select
              value={filterUrgency}
              onChange={(e) => setFilterUrgency(e.target.value)}
              className="bg-transparent text-white text-xs outline-none cursor-pointer font-medium"
            >
              <option value="All" className="bg-slate-900">All</option>
              <option value="Critical" className="bg-slate-900 text-rose-400">Critical</option>
              <option value="High" className="bg-slate-900 text-amber-400">High</option>
              <option value="Medium" className="bg-slate-900 text-blue-400">Medium</option>
              <option value="Low" className="bg-slate-900 text-slate-400">Low</option>
            </select>
          </div>

          <div className="flex items-center gap-1.5 bg-slate-800 px-2.5 py-1.5 rounded-xl border border-slate-700">
            <span className="text-slate-400 text-[11px]">Status:</span>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="bg-transparent text-white text-xs outline-none cursor-pointer font-medium"
            >
              <option value="All" className="bg-slate-900">All Statuses</option>
              <option value="In Progress" className="bg-slate-900 text-amber-400">In Progress</option>
              <option value="Assigned" className="bg-slate-900 text-blue-400">Assigned</option>
              <option value="Verified" className="bg-slate-900 text-indigo-400">Verified</option>
              <option value="Resolved" className="bg-slate-900 text-emerald-400">Resolved</option>
            </select>
          </div>
        </div>
      </div>

      {/* Map Container Element */}
      <div className="relative flex-1 w-full bg-slate-100">
        <div ref={mapContainerRef} className="absolute inset-0 z-10" />

        {/* Legend Overlay */}
        <div className="absolute bottom-4 left-4 z-20 bg-white/95 backdrop-blur-md p-3 rounded-2xl border border-slate-200 shadow-md text-[11px] space-y-1.5 pointer-events-auto">
          <p className="font-bold text-slate-800 uppercase tracking-wider text-[10px]">Marker Severity Legend</p>
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-rose-600 shrink-0" />
            <span className="text-slate-700 font-medium">Critical Emergency / Hazard</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-amber-600 shrink-0" />
            <span className="text-slate-700 font-medium">High Impact Commuter Issue</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-emerald-600 shrink-0" />
            <span className="text-slate-700 font-medium">Sanitation & General Maintenance</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-blue-600 shrink-0" />
            <span className="text-slate-700 font-medium">Water Pipeline / Utility</span>
          </div>
        </div>
      </div>
    </div>
  );
};
