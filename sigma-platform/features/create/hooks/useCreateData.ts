import { useEffect, useState } from "react";
import { getCreateDrafts, getCreateOptions } from "../services/createService";
import type { CreateDraft, CreateOption } from "../types/create.types";

export function useCreateData() {
  const [options, setOptions] = useState<CreateOption[]>([]);
  const [drafts, setDrafts] = useState<CreateDraft[]>([]);

  useEffect(() => {
    void (async () => {
      const [optionData, draftData] = await Promise.all([getCreateOptions(), getCreateDrafts()]);
      setOptions(optionData);
      setDrafts(draftData);
    })();
  }, []);

  return { options, drafts };
}
