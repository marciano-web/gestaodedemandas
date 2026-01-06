import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.57.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

interface ManageAccessRequest {
  employeeId: string;
  action: "create" | "update" | "delete" | "reset_password";
  email?: string;
  fullName?: string;
  currentAuthUserId?: string | null;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
      }
    );

    const { employeeId, action, email, fullName, currentAuthUserId }: ManageAccessRequest = await req.json();

    if (action === "create") {
      if (!email || !fullName) {
        return new Response(
          JSON.stringify({ error: "Email and fullName are required for creating access" }),
          {
            status: 400,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }

      const password = generateRandomPassword(12);

      const { data: authData, error: signUpError } = await supabaseAdmin.auth.admin.createUser({
        email: email,
        password: password,
        email_confirm: true,
        user_metadata: {
          full_name: fullName,
          needs_password_change: true,
        },
      });

      if (signUpError) {
        console.error("Error creating user:", signUpError);
        return new Response(
          JSON.stringify({ error: signUpError.message }),
          {
            status: 400,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }

      let emailSent = false;
      try {
        await sendWelcomeEmail(email, password, fullName);
        emailSent = true;
      } catch (emailError) {
        console.error("Failed to send email, but user was created:", emailError);
      }

      return new Response(
        JSON.stringify({
          success: true,
          authUserId: authData.user.id,
          message: emailSent ? "Acesso criado e email enviado com sucesso" : "Acesso criado com sucesso",
          emailSent: emailSent,
          credentials: emailSent ? undefined : { email, password }
        }),
        {
          status: 200,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    if (action === "update") {
      if (!currentAuthUserId || !email) {
        return new Response(
          JSON.stringify({ error: "Auth user ID and email are required for updating" }),
          {
            status: 400,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }

      const { error: updateError } = await supabaseAdmin.auth.admin.updateUserById(
        currentAuthUserId,
        { email: email }
      );

      if (updateError) {
        console.error("Error updating user:", updateError);
        return new Response(
          JSON.stringify({ error: updateError.message }),
          {
            status: 400,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }

      return new Response(
        JSON.stringify({
          success: true,
          message: "Email atualizado com sucesso"
        }),
        {
          status: 200,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    if (action === "delete") {
      if (!currentAuthUserId) {
        return new Response(
          JSON.stringify({ error: "Auth user ID is required for deletion" }),
          {
            status: 400,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }

      const { error: deleteError } = await supabaseAdmin.auth.admin.deleteUser(
        currentAuthUserId
      );

      if (deleteError) {
        console.error("Error deleting user:", deleteError);
        return new Response(
          JSON.stringify({ error: deleteError.message }),
          {
            status: 400,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }

      return new Response(
        JSON.stringify({
          success: true,
          message: "Acesso removido com sucesso"
        }),
        {
          status: 200,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    if (action === "reset_password") {
      if (!currentAuthUserId || !email || !fullName) {
        return new Response(
          JSON.stringify({ error: "Auth user ID, email, and fullName are required for password reset" }),
          {
            status: 400,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }

      const newPassword = generateRandomPassword(12);

      const { error: updateError } = await supabaseAdmin.auth.admin.updateUserById(
        currentAuthUserId,
        {
          password: newPassword,
          user_metadata: {
            needs_password_change: true,
          },
        }
      );

      if (updateError) {
        console.error("Error resetting password:", updateError);
        return new Response(
          JSON.stringify({ error: updateError.message }),
          {
            status: 400,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }

      let emailSent = false;
      try {
        await sendWelcomeEmail(email, newPassword, fullName, false);
        emailSent = true;
      } catch (emailError) {
        console.error("Failed to send email, but password was reset:", emailError);
      }

      return new Response(
        JSON.stringify({
          success: true,
          message: emailSent ? "Senha resetada e email enviado com sucesso" : "Senha resetada com sucesso",
          emailSent: emailSent,
          credentials: emailSent ? undefined : { email, password: newPassword }
        }),
        {
          status: 200,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    return new Response(
      JSON.stringify({ error: "Invalid action" }),
      {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );

  } catch (error: any) {
    console.error("Error in manage-employee-access:", error);
    return new Response(
      JSON.stringify({ error: error.message || "Internal server error" }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});

function generateRandomPassword(length: number): string {
  const uppercase = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  const lowercase = "abcdefghijklmnopqrstuvwxyz";
  const numbers = "0123456789";
  const symbols = "!@#$%^&*";
  const allChars = uppercase + lowercase + numbers + symbols;

  let password = "";
  password += uppercase[Math.floor(Math.random() * uppercase.length)];
  password += lowercase[Math.floor(Math.random() * lowercase.length)];
  password += numbers[Math.floor(Math.random() * numbers.length)];
  password += symbols[Math.floor(Math.random() * symbols.length)];

  for (let i = password.length; i < length; i++) {
    password += allChars[Math.floor(Math.random() * allChars.length)];
  }

  return password.split("").sort(() => Math.random() - 0.5).join("");
}

async function sendWelcomeEmail(email: string, password: string, fullName: string, isInitial: boolean = true) {
  try {
    const apiUrl = `${Deno.env.get("SUPABASE_URL")}/functions/v1/send-welcome-email`;
    const appUrl = Deno.env.get("APP_URL");

    console.log("Attempting to send email to:", email);
    console.log("Using API URL:", apiUrl);

    const response = await fetch(apiUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")}`,
      },
      body: JSON.stringify({
        email: email,
        password: password,
        fullName: fullName,
        isInitial: isInitial,
        appUrl: appUrl,
      }),
    });

    const result = await response.json();

    if (!response.ok) {
      console.error("Email API returned error:", result);
      throw new Error(result.error || "Failed to send email");
    }

    console.log("Email sent successfully:", result);
    return result;
  } catch (error: any) {
    console.error("Error sending welcome email:", error.message);
    throw error;
  }
}