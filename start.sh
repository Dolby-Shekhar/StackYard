#!/bin/sh
node /server/dist/server.js &
exec nginx -g 'daemon off;'
