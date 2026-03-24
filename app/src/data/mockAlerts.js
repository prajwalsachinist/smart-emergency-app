const mockAlerts = [
  {
    id: "ALR-5001",
    incidentId: "INC-1024",
    title: "Critical Fire Alarm",
    message: "Critical fire alarm in Block C",
    severity: "critical",
    time: "09:04",
    acknowledged: false,
  },
  {
    id: "ALR-5002",
    incidentId: "INC-1024",
    title: "Unit Assigned",
    message: "AMB12 assigned to incident INC1024",
    severity: "medium",
    time: "09:19",
    acknowledged: false,
  },
  {
    id: "ALR-5003",
    incidentId: "INC-1024",
    title: "Escalation Triggered",
    message: "Incident escalated to supervisor",
    severity: "high",
    time: "09:22",
    acknowledged: false,
  },
  {
    id: "ALR-5004",
    incidentId: "INC-1017",
    title: "Incident Closed",
    message: "Incident resolved",
    severity: "low",
    time: "08:56",
    acknowledged: true,
  },
];

export default mockAlerts;
