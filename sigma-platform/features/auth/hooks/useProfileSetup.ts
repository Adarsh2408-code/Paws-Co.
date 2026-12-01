import { useState } from "react";
import { defaultUsername } from "../data/profileSetup.data";

export function useProfileSetup() {
  const [username, setUsername] = useState(defaultUsername);
  const [bio, setBio] = useState("");
  const [profileImageUri, setProfileImageUri] = useState<string | null>(null);

  return {
    username,
    setUsername,
    bio,
    setBio,
    profileImageUri,
    setProfileImageUri,
  };
}
