import numpy as np
def rgb_check(rgb):
    if not isinstance(rgb,np.ndarray) or rgb.dtype!=np.uint8 or rgb.ndim!=3 or rgb.shape[2]!=3 or min(rgb.shape[:2])<16:
        raise ValueError('Expected RGB uint8 HxWx3, minimum 16x16')
