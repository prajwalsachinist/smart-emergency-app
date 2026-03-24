import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

import {
  escalateIncidentLevel as escalateIncidentLevelApi,
  getIncidents as fetchIncidentsApi,
  updateIncidentStatus as patchIncidentStatusApi,
} from "../services/api";
import { connectSocket, disconnectSocket } from "../services/socket";

const IncidentsContext = createContext(null);

function toDisplayStatus(status) {
  const key = String(status || "").toLowerCase();
  const map = {
    en_route: "en route",
    on_site: "on site",
  };
  return map[key] || key;
}

function formatTime(value) {
  if (!value) return "N/A";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "N/A";
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function normalizeIncident(incident) {
  const timeline = Array.isArray(incident.timeline) ? incident.timeline : [];
  return {
    ...incident,
    id: incident.incidentId || incident._id,
    status: toDisplayStatus(incident.status),
    reportedTime: incident.reportedTime || formatTime(incident.createdAt),
    timeline: timeline.map((item) => ({
      ...item,
      event: item.label || item.event || "Status updated",
      label: item.label || item.event || "Status updated",
      time: item.time || formatTime(item.timestamp),
      status: toDisplayStatus(item.status || incident.status),
    })),
  };
}

export function IncidentsProvider({ children }) {
  const [incidents, setIncidents] = useState([]);
  const [isLoadingIncidents, setIsLoadingIncidents] = useState(true);
  const [incidentsError, setIncidentsError] = useState(null);

  const refreshIncidents = useCallback(async () => {
    try {
      setIsLoadingIncidents(true);
      setIncidentsError(null);
      const data = await fetchIncidentsApi();
      const normalized = Array.isArray(data) ? data.map(normalizeIncident) : [];
      setIncidents(normalized);
    } catch (error) {
      setIncidentsError(error.message || "Failed to fetch incidents");
    } finally {
      setIsLoadingIncidents(false);
    }
  }, []);

  useEffect(() => {
    refreshIncidents();
  }, [refreshIncidents]);

  useEffect(() => {
    const socket = connectSocket();
    const handleIncidentChanged = () => {
      refreshIncidents();
    };

    socket.on("incidentCreated", handleIncidentChanged);
    socket.on("incidentUpdated", handleIncidentChanged);
    socket.on("incidentResolved", handleIncidentChanged);

    return () => {
      socket.off("incidentCreated", handleIncidentChanged);
      socket.off("incidentUpdated", handleIncidentChanged);
      socket.off("incidentResolved", handleIncidentChanged);
      disconnectSocket();
    };
  }, [refreshIncidents]);

  const setIncidentStatus = useCallback(async (incidentId, nextStatus, timelineLabel) => {
    const normalizedStatus = String(nextStatus || "")
      .toLowerCase()
      .replace(/\s+/g, "_");
    const updated = await patchIncidentStatusApi(incidentId, normalizedStatus, timelineLabel);
    await refreshIncidents();
    return normalizeIncident(updated);
  }, [refreshIncidents]);

  const escalateIncident = useCallback(async (incidentId, options = {}) => {
    const timelineLabel = options?.timelineLabel || "Incident escalated by operator";
    const increaseSeverity = Boolean(options?.increaseSeverity);
    const updated = await escalateIncidentLevelApi(
      incidentId,
      timelineLabel,
      increaseSeverity
    );
    await refreshIncidents();
    return normalizeIncident(updated);
  }, [refreshIncidents]);

  const createIncident = useCallback(async () => {
    await refreshIncidents();
  }, [refreshIncidents]);

  const reassignIncident = useCallback(async () => {
    await refreshIncidents();
  }, [refreshIncidents]);

  const value = useMemo(
    () => ({
      incidents,
      isLoadingIncidents,
      incidentsError,
      refreshIncidents,
      setIncidentStatus,
      escalateIncident,
      createIncident,
      reassignIncident,
    }),
    [incidents, isLoadingIncidents, incidentsError, refreshIncidents, setIncidentStatus, escalateIncident, createIncident, reassignIncident]
  );

  return <IncidentsContext.Provider value={value}>{children}</IncidentsContext.Provider>;
}

export function useIncidents() {
  const context = useContext(IncidentsContext);
  if (!context) {
    throw new Error("useIncidents must be used within IncidentsProvider");
  }
  return context;
}

export default function IncidentsContextRoutePlaceholder() {
  return null;
}
