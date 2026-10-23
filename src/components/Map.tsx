import type { Coords } from '@/types/types';
import * as L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useEffect } from 'react';
import { MapContainer, Marker, TileLayer, useMap } from 'react-leaflet';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';
import { useTheme } from "@/provider/themeContext";

const API_KEY = import.meta.env.VITE_API_KEY;
const MAPTILE_API_KEY = import.meta.env.VITE_MAPTILE_API_KEY;

L.Icon.Default.mergeOptions({
	iconUrl: markerIcon,
	iconRetinaUrl: markerIcon,
	shadowUrl: markerShadow,
});

const locationIcon = new L.Icon({
	iconUrl: markerIcon,
	iconRetinaUrl: markerIcon,
	shadowUrl: markerShadow,
	iconSize: [25, 41],
	iconAnchor: [12, 41],
	shadowSize: [41, 41],
	shadowAnchor: [12, 41],
});

type Props = {
	coords: Coords;
	onMapClick: (lat: number, lon: number) => void;
	mapType: string;
};

export default function Map({ coords, onMapClick, mapType }: Props) {
	const { lat, lon } = coords;

	return (
		<MapContainer
			center={[lat, lon]}
			zoom={5}
			style={{
				width: "100%",
				height: "100%",
			}}
		>
			<MapClick onMapClick={onMapClick} coords={coords} />
			<MapTileLayer />
			<TileLayer
				opacity={0.7}
				url={`https://tile.openweathermap.org/map/${mapType}/{z}/{x}/{y}.png?appid=${API_KEY}`}
			/>
			<Marker position={[lat, lon]} icon={locationIcon} zIndexOffset={1000} />
		</MapContainer>
	);
}

function MapClick({
	onMapClick,
	coords,
}: {
	onMapClick: (lat: number, lon: number) => void;
	coords: Coords;
}) {
	const map = useMap();

	useEffect(() => {
		map.panTo([coords.lat, coords.lon]);
	}, [map, coords.lat, coords.lon]);

	useEffect(() => {
		const handler = (e: L.LeafletMouseEvent) => {
			const { lat, lng } = e.latlng;
			onMapClick(lat, lng);
		};

		map.on("click", handler);
		return () => {
			map.off("click", handler);
		};
	}, [map, onMapClick]);

	return null;
}

function MapTileLayer() {
	const map = useMap();
	const { theme } = useTheme();

	useEffect(() => {
		const osmLayer = L.tileLayer(
			"https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
			{
				attribution: "© OpenStreetMap contributors",
			}
		);

		if (!MAPTILE_API_KEY) {
			osmLayer.addTo(map);
			return () => {
				map.removeLayer(osmLayer);
			};
		}

		const styleName = theme === "dark" ? "dataviz-v4-dark" : "dataviz-v4";
		const maptilerLayer = L.tileLayer(
			`https://api.maptiler.com/maps/${styleName}/256/{z}/{x}/{y}.png?key=${MAPTILE_API_KEY}`,
			{
				attribution: "© MapTiler © OpenStreetMap contributors",
			}
		);
		let fellBack = false;
		const handleTileError = () => {
			if (fellBack) return;
			fellBack = true;
			console.warn(
				"MapTiler tiles failed to load, falling back to OpenStreetMap tiles"
			);
			map.removeLayer(maptilerLayer);
			osmLayer.addTo(map);
		};

		maptilerLayer.on("tileerror", handleTileError);
		maptilerLayer.addTo(map);

		return () => {
			maptilerLayer.off("tileerror", handleTileError);
			map.removeLayer(maptilerLayer);
			if (map.hasLayer(osmLayer)) map.removeLayer(osmLayer);
		};
	}, [map, theme]);

	return null;
}
