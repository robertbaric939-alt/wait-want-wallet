import { useEffect, useState } from "react";

import { supabase } from "@/integrations/supabase/client";

/** Whether this browser holds a session. null until checked (the server never knows). */
export function useSignedIn(): boolean | null {
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  useEffect(() => {
    let active = true;
    void supabase.auth.getSession().then(({ data }) => {
      if (active) setSignedIn(data.session !== null);
    });
    return () => {
      active = false;
    };
  }, []);
  return signedIn;
}
