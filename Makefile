help: _header
	${info }
	@echo Opciones:
	@echo --------------------
	@echo profesor / alumno
	@echo --------------------

_header:
	@echo ----------------
	@echo TurnoClase - Vue
	@echo ----------------

profesor:
	@cd turnoclaseprofesor && VITE_USE_EMULATORS=true npm run dev

alumno:
	@cd turnoclase && VITE_USE_EMULATORS=true npm run dev
