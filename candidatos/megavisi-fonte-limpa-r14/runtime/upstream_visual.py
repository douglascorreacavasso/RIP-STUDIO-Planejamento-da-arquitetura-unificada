"""Exact function excerpts from Douglas's own repositories; no cameras, network or executables.
OTA ota/material_appearance.py Git blob 7e9f6f811d03604829a79748dc14f1a4c0b8708a, compare
OCROTA programa/motores/nitidez3d.py Git blob 94a3800501196abd0fb273ad590fc535d7bd4e1c, sharpness
Only these two functions, not the entire upstream programs.
"""
import cv2
import numpy as np

def compare(a,b):
    bands=np.asarray(a['detail_bands']); other=np.asarray(b['detail_bands'])
    return {'color_mae':float(np.mean(np.abs(np.asarray(a['median_rgb'])-b['median_rgb']))),'band_relative_error':float(np.mean(np.abs(bands-other)/np.maximum(bands,1.0))),'orientation_l1':float(np.abs(np.asarray(a['gradient_histogram'])-b['gradient_histogram']).sum()),'edge_relative_error':float(abs(a['edge_p90']-b['edge_p90'])/max(a['edge_p90'],1.0))}


def sharpness(rgb):
    if rgb.ndim != 3 or rgb.shape[2] != 3 or rgb.dtype != np.uint8 or min(rgb.shape[:2]) < 16:
        raise ValueError('Expected RGB uint8 image at least 16 x 16.')
    gray = cv2.cvtColor(rgb, cv2.COLOR_RGB2GRAY).astype(np.float32)
    # Ignore border effects. Normalize by contrast to reduce exposure sensitivity.
    lo, hi = np.percentile(gray, [2, 98])
    if hi-lo < 8:
        return None
    gray = np.clip((gray-lo)/(hi-lo),0,1).astype(np.float32)
    lap = cv2.Laplacian(gray, cv2.CV_32F)[4:-4,4:-4]
    return float(np.mean(lap*lap))


