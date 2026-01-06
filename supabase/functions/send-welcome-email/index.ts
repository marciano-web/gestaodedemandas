import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    const { email, password, fullName, isInitial, appUrl } = await req.json();

    console.log("Sending welcome email to:", email);
    console.log("App URL:", appUrl);

    const loginUrl = appUrl || Deno.env.get('APP_URL') || 'http://localhost:5173';

    const emailContent = isInitial
      ? `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background: #2563eb; color: white; padding: 20px; text-align: center; border-radius: 8px 8px 0 0; }
    .content { background: #f9fafb; padding: 30px; border-radius: 0 0 8px 8px; }
    .credentials { background: white; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #2563eb; }
    .button { display: inline-block; padding: 12px 30px; background: #2563eb; color: white; text-decoration: none; border-radius: 6px; margin: 20px 0; }
    .footer { text-align: center; margin-top: 20px; color: #6b7280; font-size: 14px; }
    .link { color: #2563eb; word-break: break-all; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>Bem-vindo ao Sistema de Gestão de Serviços</h1>
    </div>
    <div class="content">
      <p>Olá ${fullName},</p>
      <p>Você foi configurado como <strong>Administrador Inicial</strong> do sistema.</p>

      <div class="credentials">
        <h3>Suas credenciais de acesso:</h3>
        <p><strong>Email:</strong> ${email}</p>
        <p><strong>Senha:</strong> ${password}</p>
      </div>

      <p>Por favor, faça login no sistema e altere sua senha na primeira oportunidade.</p>

      <a href="${loginUrl}" class="button">Acessar Sistema</a>

      <p style="font-size: 14px; color: #6b7280;">Ou copie e cole este link no seu navegador:</p>
      <p class="link">${loginUrl}</p>

      <div class="footer">
        <p>Este é um email automático. Por favor, não responda.</p>
      </div>
    </div>
  </div>
</body>
</html>
      `
      : `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background: #2563eb; color: white; padding: 20px; text-align: center; border-radius: 8px 8px 0 0; }
    .content { background: #f9fafb; padding: 30px; border-radius: 0 0 8px 8px; }
    .credentials { background: white; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #2563eb; }
    .button { display: inline-block; padding: 12px 30px; background: #2563eb; color: white; text-decoration: none; border-radius: 6px; margin: 20px 0; }
    .warning { background: #fef3c7; padding: 15px; border-radius: 6px; border-left: 4px solid #f59e0b; margin: 20px 0; }
    .footer { text-align: center; margin-top: 20px; color: #6b7280; font-size: 14px; }
    .link { color: #2563eb; word-break: break-all; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>Bem-vindo ao Sistema</h1>
    </div>
    <div class="content">
      <p>Olá ${fullName},</p>
      <p>Sua conta foi criada no Sistema de Gestão de Serviços.</p>

      <div class="credentials">
        <h3>Suas credenciais de acesso:</h3>
        <p><strong>Email:</strong> ${email}</p>
        <p><strong>Senha temporária:</strong> ${password}</p>
      </div>

      <div class="warning">
        <strong>⚠️ Importante:</strong> Esta é uma senha temporária. Você será solicitado a criar uma nova senha no primeiro login.
      </div>

      <a href="${loginUrl}" class="button">Acessar Sistema</a>

      <p style="font-size: 14px; color: #6b7280;">Ou copie e cole este link no seu navegador:</p>
      <p class="link">${loginUrl}</p>

      <div class="footer">
        <p>Este é um email automático. Por favor, não responda.</p>
      </div>
    </div>
  </div>
</body>
</html>
      `;

    const resendApiKey = Deno.env.get('RESEND_API_KEY');

    if (!resendApiKey) {
      console.error("RESEND_API_KEY not found");
      throw new Error("Email service not configured");
    }

    console.log("Sending email via Resend API...");

    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${resendApiKey}`,
      },
      body: JSON.stringify({
        from: "Sistema de Gestão <onboarding@resend.dev>",
        to: [email],
        subject: isInitial ? "Configuração Inicial - Sistema de Gestão" : "Bem-vindo ao Sistema de Gestão",
        html: emailContent,
      }),
    });

    const data = await response.json();

    console.log("Resend API response:", data);

    if (!response.ok) {
      throw new Error(data.message || "Failed to send email");
    }

    return new Response(
      JSON.stringify({ success: true, message: "Email sent successfully", data }),
      {
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
      }
    );
  } catch (error: any) {
    console.error("Error sending email:", error);
    return new Response(
      JSON.stringify({ success: false, error: error.message }),
      {
        status: 500,
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
      }
    );
  }
});