// catat perubahan status janji ke tabel appointment_status_logs.
// changedBy: "patient", "doctor", "admin", atau "system"
export async function writeStatusLog(client, appointmentId, oldStatus, newStatus, changedBy, note) {
  await client.query(
    `INSERT INTO public.appointment_status_logs
       (appointment_id, old_status, new_status, changed_by, note)
     VALUES ($1, $2, $3, $4, $5)`,
    [appointmentId, oldStatus, newStatus, changedBy, note],
  );
}
