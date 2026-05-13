import { useState, useEffect, useCallback } from "react";
import { AppData } from "./types";
import { blankData } from "./db";
import { loadData, saveData } from "./db";

export function useData() {
  const [data, setData] = useState<AppData>(blankData);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState("");

  useEffect(() => {
    loadData().then((d) => {
      setData(d);
      setLoading(false);
    });
  }, []);

  const save = useCallback(
    (newData: AppData, msg?: string) => {
      setData(newData);
      saveData(newData).then(() => {
        if (msg) {
          setToast(msg);
          setTimeout(() => setToast(""), 2500);
        }
      });
    },
    []
  );

  return { data, save, loading, toast };
}