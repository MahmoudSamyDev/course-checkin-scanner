import { useEffect } from "react";
import { useDeleteProfileMutation } from "@/api/Features/profileApis";
import { clearProfile } from "@/redux/Slices/Profile/profileSlice";
import { clearUser } from "@/redux/Slices/authSlice";
import type { Error_TP } from "@/utils/Types/generalUsage";
import { useAppDispatch } from "@/redux/hooks";

function useDeleteProfile() {
  const dispatch = useAppDispatch();
  const [deleteProfile, { isSuccess, isLoading, isError, error }] = useDeleteProfileMutation();

  useEffect(() => {
    if (isSuccess) {
      dispatch(clearProfile());
      dispatch(clearUser());
    }
    if (isError) {
      console.error("Error deleting profile:", error);
    }
  }, [isSuccess, isError, dispatch, error]);

  return {
    deleteProfile,
    isSuccess,
    isLoading,
    isError,
    error: error as Error_TP,
  };
}

export default useDeleteProfile;
