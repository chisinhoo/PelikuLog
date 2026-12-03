// Sends the password reset email through EmailJS, from the Gmail connected in EmailJS.
// Needs the four EMAILJS_ values in server/.env. The template uses {{to_email}}, {{name}} and {{link}}.
async function sendResetEmail({ to, name, link }) {
  const { EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_ID, EMAILJS_PUBLIC_KEY, EMAILJS_PRIVATE_KEY } = process.env;

  if (!EMAILJS_SERVICE_ID || !EMAILJS_TEMPLATE_ID || !EMAILJS_PUBLIC_KEY || !EMAILJS_PRIVATE_KEY) {
    throw new Error("Add the four EMAILJS_ values to server/.env first.");
  }

  const response = await fetch("https://api.emailjs.com/api/v1.0/email/send", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      service_id: EMAILJS_SERVICE_ID,
      template_id: EMAILJS_TEMPLATE_ID,
      user_id: EMAILJS_PUBLIC_KEY,
      accessToken: EMAILJS_PRIVATE_KEY,
      template_params: { to_email: to, name, link }
    })
  });

  if (!response.ok) {
    throw new Error(`EmailJS didn't send the email (${response.status}): ${await response.text()}`);
  }
}

module.exports = { sendResetEmail };
