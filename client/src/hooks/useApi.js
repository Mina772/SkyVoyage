import { useCallback, useEffect, useRef, useState } from 'react';
import { api, errorMessage } from '../services/api.js';

/**
 * Declarative GET hook with loading/error state and refetch.
 * @param {string|null} url - pass null to skip fetching
 * @param {object} [options] - { params }
 */
export const useApi = (url, options = {}) => {
  const [data, setData] = useState(null);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(Boolean(url));
  const [error, setError] = useState(null);
  const paramsKey = JSON.stringify(options.params || {});
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const fetchData = useCallback(async () => {
    if (!url) return;
    setLoading(true);
    setError(null);
    try {
      const { data: res } = await api.get(url, { params: JSON.parse(paramsKey) });
      if (mounted.current) {
        setData(res.data);
        setMeta(res.meta || null);
      }
    } catch (err) {
      if (mounted.current) setError(errorMessage(err));
    } finally {
      if (mounted.current) setLoading(false);
    }
  }, [url, paramsKey]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return { data, meta, loading, error, refetch: fetchData };
};

/** Imperative mutation helper with loading/error state. */
export const useMutation = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const mutate = useCallback(async (method, url, body, config) => {
    setLoading(true);
    setError(null);
    try {
      const { data } = await api[method](url, body, config);
      return { ok: true, data: data.data, meta: data.meta };
    } catch (err) {
      const msg = errorMessage(err);
      setError(msg);
      return { ok: false, error: msg, details: err?.response?.data?.error?.details };
    } finally {
      setLoading(false);
    }
  }, []);

  return { mutate, loading, error, setError };
};
