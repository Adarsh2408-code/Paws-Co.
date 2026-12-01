import { useEffect, useState } from "react";
import { getAccountSettingsSeed } from "../services/profileService";
import type { AccountSettingsSeed } from "../types/profile.types";

export function useAccountSettingsSeed() {
  const [seed, setSeed] = useState<AccountSettingsSeed | null>(null);

  useEffect(() => {
    void getAccountSettingsSeed().then(setSeed);
  }, []);

  return seed;
}
