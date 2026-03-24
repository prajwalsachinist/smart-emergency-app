import { Platform } from "react-native";
import axios from "axios/dist/browser/axios.cjs";

const FALLBACK_BASE_URL =
  Platform.OS === "android" ? "http://10.0.2.2:5000/api" : "http://localhost:5000/api";

export const API_BASE_URL = process.env.EXPO_PUBLIC_API_BASE_URL || FALLBACK_BASE_URL;

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
});

export const getIncidents = async () => {
  const response = await api.get("/incidents");
  return response.data;
};

export const getIncidentById = async (id) => {
  const response = await api.get(`/incidents/${id}`);
  return response.data;
};

export const createIncident = async (data) => {
  const response = await api.post("/incidents", data);
  return response.data;
};

export const updateIncidentStatus = async (id, status, timelineLabel) => {
  const response = await api.post(`/incidents/${id}/status`, { status, timelineLabel });
  return response.data;
};

export const escalateIncidentLevel = async (id, timelineLabel, increaseSeverity = false) => {
  const response = await api.post(`/incidents/${id}/escalate`, { timelineLabel, increaseSeverity });
  return response.data;
};

export const getUnits = async () => {
  const response = await api.get("/units");
  return response.data;
};

export const getNotifications = async (role = "all", limit = 50, unitId = null) => {
  const params = { role, limit };
  if (unitId) {
    params.unitId = unitId;
  }
  const response = await api.get("/notifications", {
    params,
  });
  return response.data;
};

export const simulateIncident = async (type) => {
  const response = await api.post("/simulate/incident", { type });
  return response.data;
};

export default api;
