import { useState, useEffect, useCallback } from "react";
import { getProjectPosts } from "../firebase/projectPosts";

const useProjectPosts = (projectId) => {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);

  const refetch = useCallback(async () => {
    if (!projectId) return;
    setLoading(true);
    try {
      setPosts(await getProjectPosts(projectId));
    } catch (err) {
      console.error("[useProjectPosts] fetch failed:", err.message);
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    refetch();
  }, [refetch]);

  return { posts, loading, refetch };
};

export default useProjectPosts;
