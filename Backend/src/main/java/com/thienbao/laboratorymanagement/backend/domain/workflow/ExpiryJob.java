package com.thienbao.laboratorymanagement.backend.domain.workflow;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.dao.DataAccessException;

@Component
@org.springframework.boot.autoconfigure.condition.ConditionalOnProperty(name = "workflow.expiry.enabled", matchIfMissing = true)
public class ExpiryJob {
	private final JdbcTemplate jdbc;

	public ExpiryJob(JdbcTemplate jdbc) {
		this.jdbc = jdbc;
	}

	@Scheduled(initialDelay = 60000, fixedDelay = 60000)
	public void advance() {
		try {
			if (Boolean.TRUE.equals(jdbc.queryForObject("select to_regclass('cron.job') is not null", Boolean.class)) &&
					Boolean.TRUE.equals(jdbc.queryForObject("select exists(select from cron.job where jobname='advance-lab-workflows' and active)", Boolean.class)))
				return;
		} catch (DataAccessException unavailable) {
			// Some hosted databases hide cron.job. The update skips locked and completed rows.
		}
		jdbc.execute("select public.advance_lab_workflows()");
	}
}
