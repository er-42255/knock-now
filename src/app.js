'use strict';

if (location.hash === '#door') require('./door').door();
else require('./desk').desk();